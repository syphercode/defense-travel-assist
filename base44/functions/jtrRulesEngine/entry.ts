import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

// ─── JTR Rule Definitions ─────────────────────────────────────────────────────
// Each rule returns { passed: bool, flag: string, detail: string, severity: "warn"|"fail" }

function ruleHighCost(auth) {
  const THRESHOLD = 5000;
  const cost = auth.estimated_cost || 0;
  if (cost > THRESHOLD) {
    return { passed: false, flag: "HIGH_COST", severity: "warn",
      detail: `Estimated cost $${cost.toLocaleString()} exceeds $${THRESHOLD.toLocaleString()} — requires additional justification per JTR Ch. 2.` };
  }
  return { passed: true };
}

function ruleLongDuration(auth) {
  if (!auth.departure_date || !auth.return_date) return { passed: true };
  const nights = Math.ceil((new Date(auth.return_date) - new Date(auth.departure_date)) / 86400000);
  if (nights > 30) {
    return { passed: false, flag: "LONG_DURATION", severity: "warn",
      detail: `Trip duration of ${nights} days may require special authorization per JTR par. 020211.` };
  }
  return { passed: true };
}

function rulePurposeMissing(auth) {
  if (!auth.purpose || auth.purpose.trim().length < 15) {
    return { passed: false, flag: "PURPOSE_INSUFFICIENT", severity: "fail",
      detail: "Official purpose is missing or too brief — must clearly state mission necessity per JTR Ch. 2." };
  }
  return { passed: true };
}

function ruleConferenceNoName(auth) {
  if (auth.trip_type === "Conference" && !auth.conference_name?.trim()) {
    return { passed: false, flag: "CONFERENCE_NAME_MISSING", severity: "fail",
      detail: "Conference travel requires the official conference name (JTR par. 030801)." };
  }
  return { passed: true };
}

function ruleNoAO(auth) {
  if (!auth.ao_email?.trim()) {
    return { passed: false, flag: "NO_APPROVING_OFFICIAL", severity: "fail",
      detail: "Approving Official email is required — no approval chain defined." };
  }
  return { passed: true };
}

function ruleAdvancePayHigh(auth) {
  const advance = auth.advance_pay || 0;
  const total = auth.estimated_cost || 0;
  if (advance > 0 && total > 0 && advance / total > 0.80) {
    return { passed: false, flag: "ADVANCE_PAY_EXCESSIVE", severity: "warn",
      detail: `Advance pay ($${advance}) is ${Math.round(advance/total*100)}% of estimated cost — generally limited to 80% per JTR par. 010501.` };
  }
  return { passed: true };
}

function rulePOVLongDistance(auth) {
  if (auth.transportation_mode === "POV" && auth.destination_country !== "Local") {
    return { passed: false, flag: "POV_VERIFY_ADVANTAGE", severity: "warn",
      detail: "POV use requires Constructive Cost Comparison — verify POV is more advantageous than commercial air per JTR par. 020302." };
  }
  return { passed: true };
}

function ruleGTCCRequired(auth) {
  const cost = auth.estimated_cost || 0;
  if (cost > 250 && auth.gtcc_used === false) {
    return { passed: false, flag: "GTCC_NOT_USED", severity: "warn",
      detail: "GTCC use is mandatory for official travel expenses over $250 unless an exception applies (JTR par. 054701)." };
  }
  return { passed: true };
}

function ruleOverseasNoPassport(auth) {
  const country = (auth.destination_country || "USA").toUpperCase();
  if (country !== "USA" && country !== "UNITED STATES" && !auth.orders_number?.trim()) {
    return { passed: false, flag: "OVERSEAS_NO_ORDERS", severity: "fail",
      detail: "Overseas travel must have valid orders number — authorization cannot be approved without orders reference (JTR Ch. 4)." };
  }
  return { passed: true };
}

function ruleLodgingExceedsPerDiem(auth) {
  const lodging = auth.lodging_rate || 0;
  const perDiem = auth.per_diem_rate || 0;
  // Common CONUS max is ~$150-$250 depending on city; if lodging > 1.5x per diem and both set, flag it
  if (lodging > 0 && perDiem > 0 && lodging > perDiem * 1.5) {
    return { passed: false, flag: "LODGING_EXCEEDS_RATE", severity: "warn",
      detail: `Lodging rate ($${lodging}/night) appears to exceed per diem rates — confirm actual GSA locality rate per JTR App. A.` };
  }
  return { passed: true };
}

function ruleReturnBeforeDeparture(auth) {
  if (auth.departure_date && auth.return_date) {
    if (new Date(auth.return_date) < new Date(auth.departure_date)) {
      return { passed: false, flag: "INVALID_DATES", severity: "fail",
        detail: "Return date is before departure date — dates are invalid." };
    }
  }
  return { passed: true };
}

// ─── Engine ──────────────────────────────────────────────────────────────────

const RULES = [
  ruleReturnBeforeDeparture,
  rulePurposeMissing,
  ruleNoAO,
  ruleConferenceNoName,
  ruleOverseasNoPassport,
  ruleHighCost,
  ruleLongDuration,
  ruleAdvancePayHigh,
  rulePOVLongDistance,
  ruleGTCCRequired,
  ruleLodgingExceedsPerDiem,
];

function runRulesEngine(auth) {
  const failures = [];
  const warnings = [];

  for (const rule of RULES) {
    const result = rule(auth);
    if (!result.passed) {
      if (result.severity === "fail") failures.push({ flag: result.flag, detail: result.detail, severity: result.severity });
      else warnings.push({ flag: result.flag, detail: result.detail, severity: result.severity });
    }
  }

  const jtr_tag = failures.length > 0 ? "Flagged" : warnings.length > 0 ? "Flagged" : "Green";

  // Green = auto-approvable, Flagged = needs manual AO review
  return {
    jtr_tag,
    failures,
    warnings,
    rules_checked: RULES.length,
    summary: jtr_tag === "Green"
      ? "All JTR rules passed. This authorization meets auto-approval criteria."
      : `Found ${failures.length} violation(s) and ${warnings.length} warning(s) requiring AO review.`,
  };
}

// ─── Handler ─────────────────────────────────────────────────────────────────

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const { authorization_id, auth_data } = await req.json();

    let auth;
    if (authorization_id) {
      const docs = await base44.entities.TravelAuthorization.filter({ id: authorization_id });
      auth = docs[0];
      if (!auth) return Response.json({ error: 'Authorization not found' }, { status: 404 });
    } else if (auth_data) {
      auth = auth_data;
    } else {
      return Response.json({ error: 'Provide authorization_id or auth_data' }, { status: 400 });
    }

    const result = runRulesEngine(auth);

    // If authorization_id provided, persist the tag back to the record
    if (authorization_id) {
      await base44.entities.TravelAuthorization.update(authorization_id, {
        jtr_tag: result.jtr_tag,
        jtr_flags: [...result.failures, ...result.warnings].map(f => f.flag),
        ai_notes: auth.ai_notes
          ? `${auth.ai_notes}\n\n[JTR Engine] ${result.summary}`
          : `[JTR Engine] ${result.summary}`,
      });
    }

    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});