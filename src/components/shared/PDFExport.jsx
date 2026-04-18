import { jsPDF } from "jspdf";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmt = (v) => (v ? String(v) : "—");
const fmtDate = (d) => {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }); }
  catch { return String(d); }
};
const fmtMoney = (v) => (v != null && v !== "" ? `$${parseFloat(v).toFixed(2)}` : "—");

const NAVY  = [26, 54, 93];
const GOLD  = [180, 140, 30];
const LGRAY = [245, 247, 250];
const MGRAY = [180, 185, 195];
const BLACK = [20, 20, 30];

function addHeader(doc, title, docNumber, pageW) {
  // Navy banner
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageW, 22, "F");

  // Gold accent stripe
  doc.setFillColor(...GOLD);
  doc.rect(0, 22, pageW, 2.5, "F");

  // DTS logo text
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text("DEFENSE TRAVEL SYSTEM", 14, 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 200, 230);
  doc.text("Department of Defense · Official Travel Document", 14, 17);

  // Document type & number (right side)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(255, 220, 100);
  doc.text(title, pageW - 14, 10, { align: "right" });

  doc.setFont("courier", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 200, 230);
  doc.text(fmt(docNumber), pageW - 14, 17, { align: "right" });

  return 34; // cursor Y after header
}

function addCUIBanner(doc, pageW, y) {
  doc.setFillColor(74, 74, 0);
  doc.rect(0, y, pageW, 7, "F");
  doc.setFont("courier", "bold");
  doc.setFontSize(7);
  doc.setTextColor(255, 255, 0);
  doc.text("CONTROLLED UNCLASSIFIED INFORMATION // FOR OFFICIAL USE ONLY", pageW / 2, y + 4.5, { align: "center" });
  return y + 9;
}

function addSection(doc, label, y, pageW) {
  doc.setFillColor(...LGRAY);
  doc.rect(12, y, pageW - 24, 7, "F");
  doc.setDrawColor(...MGRAY);
  doc.rect(12, y, pageW - 24, 7, "S");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...NAVY);
  doc.text(label.toUpperCase(), 16, y + 5);
  return y + 10;
}

function addField(doc, label, value, x, y, w = 80) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...MGRAY);
  doc.text(label + ":", x, y);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...BLACK);
  doc.text(fmt(value), x, y + 5);
  return y;
}

function addSignatureBlock(doc, label, name, role, y, x, w = 80) {
  doc.setDrawColor(...MGRAY);
  doc.line(x, y + 12, x + w, y + 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...MGRAY);
  doc.text(label, x, y + 16);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...BLACK);
  if (name) doc.text(name, x, y + 21);
  if (role) { doc.setFont("helvetica", "normal"); doc.text(role, x, y + 26); }
  doc.setFontSize(7);
  doc.setTextColor(...MGRAY);
  doc.text("Date: ___________________", x, y + 32);
}

function addFooter(doc, pageNum, total, pageW, pageH, docNumber, printDate) {
  doc.setDrawColor(...MGRAY);
  doc.line(12, pageH - 18, pageW - 12, pageH - 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...MGRAY);
  doc.text(`Document: ${fmt(docNumber)}`, 14, pageH - 12);
  doc.text(`Printed: ${printDate}`, pageW / 2, pageH - 12, { align: "center" });
  doc.text(`Page ${pageNum} of ${total}`, pageW - 14, pageH - 12, { align: "right" });
  doc.setFont("courier", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(140, 140, 140);
  doc.text("UNCLASSIFIED // FOR OFFICIAL USE ONLY — DO NOT REPRODUCE WITHOUT AUTHORIZATION", pageW / 2, pageH - 7, { align: "center" });
}

// ─── Authorization PDF ────────────────────────────────────────────────────────
export function exportAuthorizationPDF(auth) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "letter" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const printDate = new Date().toLocaleString();

  let y = addHeader(doc, "TRAVEL AUTHORIZATION", auth.document_number, pageW);
  y = addCUIBanner(doc, pageW, y);
  y += 4;

  // ── Section 1: Traveler Info ──
  y = addSection(doc, "1. Traveler Information", y, pageW);
  addField(doc, "Full Name", auth.traveler_name, 14, y);
  addField(doc, "Rank / Grade", auth.traveler_rank, 100, y);
  y += 12;
  addField(doc, "Unit / Organization", auth.traveler_unit, 14, y);
  addField(doc, "Email", auth.traveler_email, 100, y);
  y += 14;

  // ── Section 2: Trip Details ──
  y = addSection(doc, "2. Trip Details", y, pageW);
  addField(doc, "Trip Type", auth.trip_type, 14, y);
  addField(doc, "Transport Mode", auth.transportation_mode, 100, y);
  y += 12;
  addField(doc, "Departure Location", auth.departure_location, 14, y);
  addField(doc, "Destination", [auth.destination_city, auth.destination_state, auth.destination_country].filter(Boolean).join(", "), 100, y);
  y += 12;
  addField(doc, "Departure Date", fmtDate(auth.departure_date), 14, y);
  addField(doc, "Return Date", fmtDate(auth.return_date), 100, y);
  y += 14;

  // Official Purpose (wraps)
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...MGRAY);
  doc.text("Official Purpose:", 14, y);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...BLACK);
  const purposeLines = doc.splitTextToSize(fmt(auth.purpose), pageW - 28);
  doc.text(purposeLines, 14, y + 5);
  y += 5 + purposeLines.length * 4.5 + 6;

  // ── Section 3: Cost Estimate ──
  y = addSection(doc, "3. Cost Estimate", y, pageW);
  const costRows = [
    ["Lodging (per night)", fmtMoney(auth.lodging_rate)],
    ["Per Diem (per day)", fmtMoney(auth.per_diem_rate)],
    ["M&IE (per day)", fmtMoney(auth.mie_rate)],
    ["Transportation", fmtMoney(auth.transportation_cost)],
    ["Advance Pay", fmtMoney(auth.advance_pay)],
  ].filter(([, v]) => v !== "—");

  costRows.forEach(([label, val], i) => {
    if (i % 2 === 0) { doc.setFillColor(250, 251, 253); doc.rect(12, y - 1, pageW - 24, 8, "F"); }
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...BLACK);
    doc.text(label, 16, y + 5);
    doc.setFont("helvetica", "bold");
    doc.text(val, pageW - 16, y + 5, { align: "right" });
    y += 8;
  });

  // Total line
  doc.setDrawColor(...NAVY);
  doc.setLineWidth(0.5);
  doc.line(12, y, pageW - 12, y);
  y += 2;
  doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(...NAVY);
  doc.text("TOTAL ESTIMATED COST", 16, y + 5);
  doc.text(fmtMoney(auth.estimated_cost), pageW - 16, y + 5, { align: "right" });
  doc.setLineWidth(0.2);
  y += 12;

  // GTCC
  doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...MGRAY);
  doc.text(`Government Travel Charge Card (GTCC): ${auth.gtcc_used ? "Required" : "Not Required"}`, 14, y);
  y += 6;

  // Fund cite
  if (auth.fund_cite || auth.orders_number) {
    y += 2;
    if (auth.fund_cite) { addField(doc, "Fund Cite", auth.fund_cite, 14, y); }
    if (auth.orders_number) { addField(doc, "Orders Number", auth.orders_number, 100, y); }
    y += 12;
  }

  // ── Section 4: Approval Chain ──
  y = addSection(doc, "4. Approval Chain", y, pageW);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...MGRAY);
  doc.text(`Approving Official: ${fmt(auth.approving_official || auth.ao_email)}`, 14, y + 5);
  if (auth.finance_officer) doc.text(`Finance Officer: ${fmt(auth.finance_officer)}`, 14, y + 11);
  y += auth.finance_officer ? 18 : 12;

  if (auth.ai_notes) {
    y = addSection(doc, "5. AI Compliance Analysis", y, pageW);
    const aiLines = doc.splitTextToSize(fmt(auth.ai_notes), pageW - 28);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...BLACK);
    doc.text(aiLines, 14, y + 1);
    y += aiLines.length * 4 + 6;
    if (auth.risk_score !== undefined) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(8);
      doc.setTextColor(auth.risk_score < 30 ? 22 : auth.risk_score < 60 ? 140 : 200, auth.risk_score < 30 ? 140 : auth.risk_score < 60 ? 100 : 30, 30);
      doc.text(`AI Risk Score: ${auth.risk_score}/100`, 14, y);
      y += 8;
    }
  }

  // Comments
  if (auth.comments) {
    y = addSection(doc, "Traveler Comments", y, pageW);
    const cLines = doc.splitTextToSize(fmt(auth.comments), pageW - 28);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...BLACK);
    doc.text(cLines, 14, y + 1);
    y += cLines.length * 4 + 6;
  }

  // ── Signature Page ──
  doc.addPage();
  y = addHeader(doc, "TRAVEL AUTHORIZATION — SIGNATURES", auth.document_number, pageW);
  y += 8;

  doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(...NAVY);
  doc.text("SIGNATURE AND CERTIFICATION BLOCK", pageW / 2, y, { align: "center" });
  y += 6;
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(...MGRAY);
  const certText = "I certify that this travel is necessary for official purposes and that all information provided is accurate and complete to the best of my knowledge. I understand that false statements or claims may result in disciplinary action and/or prosecution under applicable law.";
  const certLines = doc.splitTextToSize(certText, pageW - 28);
  doc.text(certLines, 14, y);
  y += certLines.length * 4 + 12;

  // Signature blocks
  addSignatureBlock(doc, "Traveler Signature", auth.traveler_name, `${auth.traveler_rank || ""} ${auth.traveler_unit || ""}`.trim(), y, 14, 80);
  addSignatureBlock(doc, "Approving Official Signature", auth.approving_official, "Approving Official (AO)", y, pageW / 2 + 5, 80);
  y += 40;
  addSignatureBlock(doc, "Finance Officer Signature", auth.finance_officer || "", "Finance / Comptroller", y, 14, 80);
  addSignatureBlock(doc, "Commander / DTA Signature", "", "DTA / Commander", y, pageW / 2 + 5, 80);

  addFooter(doc, 1, 2, pageW, pageH, auth.document_number, printDate);
  doc.setPage(2);
  addFooter(doc, 2, 2, pageW, pageH, auth.document_number, printDate);

  doc.save(`DTS-Authorization-${auth.document_number || "DRAFT"}.pdf`);
}

// ─── Voucher PDF ──────────────────────────────────────────────────────────────
export function exportVoucherPDF(voucher) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "letter" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const printDate = new Date().toLocaleString();

  let y = addHeader(doc, "TRAVEL VOUCHER (DD 1351-2)", voucher.document_number, pageW);
  y = addCUIBanner(doc, pageW, y);
  y += 4;

  // ── Section 1: Traveler Info ──
  y = addSection(doc, "1. Traveler Information", y, pageW);
  addField(doc, "Full Name", voucher.traveler_name, 14, y);
  addField(doc, "Unit / Organization", voucher.traveler_unit, 100, y);
  y += 12;
  addField(doc, "Email", voucher.traveler_email, 14, y);
  addField(doc, "Reimbursement Method", voucher.reimbursement_method, 100, y);
  y += 14;

  // ── Section 2: Trip Dates ──
  y = addSection(doc, "2. Travel Period", y, pageW);
  addField(doc, "Trip Type", voucher.trip_type, 14, y);
  addField(doc, "Destination", voucher.destination_city, 100, y);
  y += 12;
  addField(doc, "Authorized Departure", fmtDate(voucher.departure_date), 14, y);
  addField(doc, "Authorized Return", fmtDate(voucher.return_date), 100, y);
  y += 12;
  addField(doc, "Actual Departure", fmtDate(voucher.actual_departure_date), 14, y);
  addField(doc, "Actual Return", fmtDate(voucher.actual_return_date), 100, y);
  y += 14;

  // ── Section 3: Expense Claim ──
  y = addSection(doc, "3. Expense Claim Summary (JTR-Compliant)", y, pageW);

  const expenseRows = [
    ["Lodging Expenses", fmtMoney(voucher.lodging_claimed)],
    ["M&IE (Meals & Incidentals)", fmtMoney(voucher.mie_claimed)],
    ["Transportation", fmtMoney(voucher.transportation_claimed)],
    ["Other Expenses", fmtMoney(voucher.other_expenses)],
    ["GTCC Charges", fmtMoney(voucher.gtcc_charges)],
  ].filter(([, v]) => v !== "—");

  expenseRows.forEach(([label, val], i) => {
    if (i % 2 === 0) { doc.setFillColor(250, 251, 253); doc.rect(12, y - 1, pageW - 24, 8, "F"); }
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...BLACK);
    doc.text(label, 16, y + 5);
    doc.setFont("helvetica", "bold");
    doc.text(val, pageW - 16, y + 5, { align: "right" });
    y += 8;
  });

  doc.setDrawColor(...NAVY); doc.setLineWidth(0.4);
  doc.line(12, y, pageW - 12, y); y += 2;
  doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(...NAVY);
  doc.text("TOTAL CLAIMED", 16, y + 5);
  doc.text(fmtMoney(voucher.total_claimed), pageW - 16, y + 5, { align: "right" });
  y += 10;
  doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...BLACK);
  doc.text(`Less: Advance Received:   ${fmtMoney(voucher.total_advance)}`, 16, y);
  y += 7;
  doc.setFont("helvetica", "bold"); doc.setFontSize(9);
  if ((voucher.amount_due_traveler || 0) > 0) {
    doc.setTextColor(22, 120, 50);
    doc.text(`AMOUNT DUE TRAVELER:   ${fmtMoney(voucher.amount_due_traveler)}`, 16, y);
  } else {
    doc.setTextColor(180, 40, 40);
    doc.text(`AMOUNT DUE GOVERNMENT:   ${fmtMoney(voucher.amount_due_government)}`, 16, y);
  }
  doc.setLineWidth(0.2);
  y += 12;

  // ── Itemized receipts ──
  if (voucher.expense_items?.length > 0) {
    y = addSection(doc, "4. Itemized Expense Details", y, pageW);
    const colX = [14, 55, 100, 135, pageW - 16];

    doc.setFillColor(...NAVY);
    doc.rect(12, y - 1, pageW - 24, 7, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(7.5); doc.setTextColor(255, 255, 255);
    ["Date", "Vendor / Description", "Category", "Amount", "Receipt"].forEach((h, i) => {
      doc.text(h, colX[i], y + 4, i === 4 ? { align: "right" } : {});
    });
    y += 8;

    voucher.expense_items.forEach((item, idx) => {
      if (y > pageH - 40) { doc.addPage(); y = 20; }
      if (idx % 2 === 0) { doc.setFillColor(248, 249, 252); doc.rect(12, y - 1, pageW - 24, 7, "F"); }
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(...BLACK);
      doc.text(fmt(item.date), colX[0], y + 4);
      const desc = `${item.vendor ? item.vendor + " — " : ""}${item.description || ""}`;
      doc.text(doc.splitTextToSize(desc, 40)[0], colX[1], y + 4);
      doc.text(fmt(item.category), colX[2], y + 4);
      doc.setFont("helvetica", "bold");
      doc.text(fmtMoney(item.amount), colX[3] + 15, y + 4, { align: "right" });
      doc.setFont("helvetica", "normal"); doc.setFontSize(7); doc.setTextColor(item.receipt_attached ? 22 : 180, item.receipt_attached ? 120 : 40, 50);
      doc.text(item.receipt_attached ? "✓ Yes" : "No", colX[4], y + 4, { align: "right" });
      y += 7;
    });
    y += 4;
  }

  // AI Analysis
  if (voucher.ai_analysis || (voucher.anomaly_flags?.length > 0)) {
    y = addSection(doc, "AI Compliance Analysis", y, pageW);
    if (voucher.compliance_score !== undefined) {
      doc.setFont("helvetica", "bold"); doc.setFontSize(8);
      const score = voucher.compliance_score;
      doc.setTextColor(score >= 80 ? 22 : score >= 50 ? 140 : 200, score >= 80 ? 140 : score >= 50 ? 100 : 30, 50);
      doc.text(`Compliance Score: ${score}/100`, 14, y + 1);
      y += 6;
    }
    if (voucher.ai_analysis) {
      const aiLines = doc.splitTextToSize(fmt(voucher.ai_analysis), pageW - 28);
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(...BLACK);
      doc.text(aiLines, 14, y + 1);
      y += aiLines.length * 4 + 4;
    }
    voucher.anomaly_flags?.forEach(flag => {
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(180, 40, 40);
      doc.text(`⚠ ${flag}`, 14, y);
      y += 5;
    });
    y += 4;
  }

  // Comments
  if (voucher.comments) {
    y = addSection(doc, "Traveler Comments", y, pageW);
    const cLines = doc.splitTextToSize(fmt(voucher.comments), pageW - 28);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...BLACK);
    doc.text(cLines, 14, y + 1);
    y += cLines.length * 4 + 4;
  }

  // ── Signature Page ──
  doc.addPage();
  let sy = addHeader(doc, "TRAVEL VOUCHER — SIGNATURES", voucher.document_number, pageW);
  sy += 8;

  doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(...NAVY);
  doc.text("CERTIFICATION AND SIGNATURE BLOCK", pageW / 2, sy, { align: "center" });
  sy += 6;
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor(...MGRAY);
  const certText = "I certify that this voucher is correct and proper; that the travel was performed as stated; that any advances received are correctly reflected; and that the claim is in compliance with applicable travel regulations including the Joint Travel Regulations (JTR).";
  const certLines = doc.splitTextToSize(certText, pageW - 28);
  doc.text(certLines, 14, sy);
  sy += certLines.length * 4 + 14;

  addSignatureBlock(doc, "Traveler Signature", voucher.traveler_name, voucher.traveler_unit || "", sy, 14, 80);
  addSignatureBlock(doc, "Approving Official Signature", voucher.approving_official || "", "Approving Official (AO)", sy, pageW / 2 + 5, 80);
  sy += 42;
  addSignatureBlock(doc, "Finance Officer / Disbursing", "", "Finance / Comptroller", sy, 14, 80);
  addSignatureBlock(doc, "Reviewer Signature", "", "Travel Voucher Examiner", sy, pageW / 2 + 5, 80);

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    addFooter(doc, p, totalPages, pageW, pageH, voucher.document_number, printDate);
  }

  doc.save(`DTS-Voucher-${voucher.document_number || "DRAFT"}.pdf`);
}

// ─── Button Components ────────────────────────────────────────────────────────
export function ExportAuthorizationButton({ auth, size = "sm", variant = "outline" }) {
  return (
    <Button
      variant={variant}
      size={size}
      onClick={() => exportAuthorizationPDF(auth)}
      className="gap-2"
    >
      <FileDown className="w-4 h-4" />
      Export PDF
    </Button>
  );
}

export function ExportVoucherButton({ voucher, size = "sm", variant = "outline" }) {
  return (
    <Button
      variant={variant}
      size={size}
      onClick={() => exportVoucherPDF(voucher)}
      className="gap-2"
    >
      <FileDown className="w-4 h-4" />
      Export PDF
    </Button>
  );
}