import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

/**
 * Approval Workflow Engine
 * POST payload: { authorization_id: string }
 * - Loads the authorization
 * - Evaluates active ApprovalRules in priority order
 * - Updates the authorization status/AO based on first matching rule
 * - Sends email notifications to the AO and traveler
 */
Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { authorization_id } = await req.json();
    if (!authorization_id) return Response.json({ error: 'authorization_id required' }, { status: 400 });

    // Load authorization
    let auth;
    try {
      const auths = await base44.entities.TravelAuthorization.filter({ id: authorization_id });
      auth = auths[0];
    } catch (_) {
      return Response.json({ error: 'Authorization not found' }, { status: 404 });
    }
    if (!auth) return Response.json({ error: 'Authorization not found' }, { status: 404 });

    // Load active rules sorted by priority
    const allRules = await base44.asServiceRole.entities.ApprovalRule.list('priority', 200);
    const rules = allRules.filter(r => r.is_active !== false);

    // Calculate derived fields
    const tripDays = auth.departure_date && auth.return_date
      ? Math.ceil((new Date(auth.return_date) - new Date(auth.departure_date)) / (1000 * 60 * 60 * 24))
      : 0;

    const authFields = {
      estimated_cost: auth.estimated_cost || 0,
      trip_type: auth.trip_type || '',
      destination_country: auth.destination_country || 'USA',
      traveler_rank: auth.traveler_rank || '',
      trip_duration_days: tripDays,
      jtr_tag: auth.jtr_tag || 'Green',
      transportation_mode: auth.transportation_mode || '',
    };

    // Evaluate rules
    let matchedRule = null;
    for (const rule of rules) {
      if (!rule.conditions || rule.conditions.length === 0) {
        matchedRule = rule;
        break;
      }
      const allMatch = rule.conditions.every(cond => {
        const fieldVal = authFields[cond.field];
        const condVal = cond.value;

        if (fieldVal === undefined || fieldVal === null) return false;

        const numField = parseFloat(fieldVal);
        const numCond = parseFloat(condVal);
        const strField = String(fieldVal).toLowerCase();
        const strCond = String(condVal).toLowerCase();

        switch (cond.operator) {
          case 'gt':  return !isNaN(numField) && numField > numCond;
          case 'gte': return !isNaN(numField) && numField >= numCond;
          case 'lt':  return !isNaN(numField) && numField < numCond;
          case 'lte': return !isNaN(numField) && numField <= numCond;
          case 'eq':  return strField === strCond;
          case 'neq': return strField !== strCond;
          case 'contains': return strField.includes(strCond);
          default: return false;
        }
      });
      if (allMatch) {
        matchedRule = rule;
        break;
      }
    }

    let newStatus = 'Pending AO';
    let aoName = auth.approving_official || '';
    let aoEmail = auth.ao_email || '';
    let workflowNote = 'No matching rule — routed to default AO.';

    if (matchedRule) {
      workflowNote = `Rule matched: "${matchedRule.name}"`;

      if (matchedRule.action === 'auto_approve') {
        newStatus = 'Approved';
        workflowNote += ' — Auto-approved by workflow engine.';
      } else if (matchedRule.action === 'require_finance') {
        newStatus = 'Pending AO';
        workflowNote += ' — Finance review required.';
      } else if (matchedRule.action === 'escalate') {
        newStatus = 'Pending AO';
        if (matchedRule.ao_email) {
          aoName = matchedRule.ao_name || aoName;
          aoEmail = matchedRule.ao_email;
        }
        workflowNote += ` — Escalated to ${aoName || aoEmail}.`;
      } else {
        // route_to_ao
        newStatus = 'Pending AO';
        if (matchedRule.ao_email) {
          aoName = matchedRule.ao_name || aoName;
          aoEmail = matchedRule.ao_email;
        }
        workflowNote += ` — Routed to ${aoName || aoEmail || 'AO'}.`;
      }
    }

    // Update authorization
    await base44.entities.TravelAuthorization.update(authorization_id, {
      status: newStatus,
      approving_official: aoName || auth.approving_official,
      ao_email: aoEmail || auth.ao_email,
      comments: [auth.comments, workflowNote].filter(Boolean).join('\n'),
    });

    // Create ApprovalAction audit record
    await base44.asServiceRole.entities.ApprovalAction.create({
      document_id: authorization_id,
      document_type: 'Authorization',
      document_number: auth.document_number || '',
      action: 'Submitted',
      actor_name: auth.traveler_name || user.full_name || '',
      actor_email: auth.traveler_email || user.email || '',
      actor_role: 'Traveler',
      comments: workflowNote,
      action_date: new Date().toISOString(),
      previous_status: auth.status,
      new_status: newStatus,
    });

    // Send email to AO (or traveler if auto-approved)
    const notifyEmails = [...(matchedRule?.notify_emails || [])];

    if (newStatus === 'Approved') {
      // Auto-approved — notify traveler
      if (auth.traveler_email) {
        await base44.integrations.Core.SendEmail({
          to: auth.traveler_email,
          subject: `✅ Travel Authorization Auto-Approved — ${auth.document_number || 'New Request'}`,
          body: `Dear ${auth.traveler_name || 'Traveler'},

Your travel authorization has been automatically approved by the DoD Travel Workflow Engine.

Document: ${auth.document_number || 'N/A'}
Destination: ${auth.destination_city}, ${auth.destination_state || auth.destination_country}
Travel Dates: ${auth.departure_date} to ${auth.return_date}
Estimated Cost: $${(auth.estimated_cost || 0).toLocaleString()}

Workflow Note: ${workflowNote}

You may proceed with your travel arrangements. Please retain this notification for your records.

Defense Travel System — Automated Workflow Engine`,
        });
      }
    } else if (aoEmail) {
      // Pending AO — notify the assigned AO
      await base44.integrations.Core.SendEmail({
        to: aoEmail,
        subject: `⏳ Action Required: Travel Authorization Pending Approval — ${auth.document_number || 'New Request'}`,
        body: `Dear ${aoName || 'Approving Official'},

A travel authorization requires your review and approval action.

Traveler: ${auth.traveler_name || 'Unknown'}
Document: ${auth.document_number || 'N/A'}
Destination: ${auth.destination_city}, ${auth.destination_state || auth.destination_country}
Travel Dates: ${auth.departure_date} to ${auth.return_date}
Trip Type: ${auth.trip_type}
Estimated Cost: $${(auth.estimated_cost || 0).toLocaleString()}
JTR Tag: ${auth.jtr_tag || 'Not evaluated'}
Purpose: ${auth.purpose || 'Not specified'}

Workflow Rule Applied: ${workflowNote}

Please log in to the Defense Travel System to approve or reject this request.

This is an automated notification from the DTS Workflow Engine.`,
      });

      // Notify traveler that it's been routed
      if (auth.traveler_email) {
        await base44.integrations.Core.SendEmail({
          to: auth.traveler_email,
          subject: `📋 Travel Authorization Submitted — Pending AO Review`,
          body: `Dear ${auth.traveler_name || 'Traveler'},

Your travel authorization has been submitted and routed for approval.

Document: ${auth.document_number || 'N/A'}
Assigned AO: ${aoName || aoEmail}
Current Status: Pending AO Review

You will receive another notification once a decision has been made.

Defense Travel System — Automated Workflow Engine`,
        });
      }
    }

    // Send CC notifications
    for (const ccEmail of notifyEmails) {
      if (ccEmail && ccEmail !== aoEmail) {
        await base44.integrations.Core.SendEmail({
          to: ccEmail,
          subject: `[CC] Travel Authorization Routed — ${auth.document_number || 'New Request'}`,
          body: `This is a courtesy copy notification.\n\nTraveler: ${auth.traveler_name}\nDocument: ${auth.document_number}\nStatus: ${newStatus}\nWorkflow: ${workflowNote}`,
        });
      }
    }

    return Response.json({
      success: true,
      new_status: newStatus,
      matched_rule: matchedRule ? { id: matchedRule.id, name: matchedRule.name, action: matchedRule.action } : null,
      ao_email: aoEmail,
      workflow_note: workflowNote,
    });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});