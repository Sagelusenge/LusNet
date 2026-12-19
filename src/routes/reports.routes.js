const express = require('express');
const asyncHandler = require('../utils/async-handler');
const { authenticate, allowRoles } = require('../middleware/auth');
const { collectGlobalReport } = require('../services/global-report.service');
const { renderGlobalReport } = require('../services/global-report-pdf.service');
const router=express.Router();
router.get('/client-financials', authenticate, allowRoles('admin','manager','cashier'), asyncHandler(async(req,res)=>{
  const [rows] = await require('../config/database').pool.query(`
    WITH equipment_by_contract AS (
      SELECT c.id AS contract_id,
        COALESCE(c.equipment_total_price_usd, 0.00) AS equipment_total_usd,
        COALESCE(SUM(CASE WHEN ei.status = 'payee' THEN ei.amount_usd ELSE 0 END), 0.00) AS equipment_paid_usd
      FROM contracts c LEFT JOIN equipment_installments ei ON ei.contract_id = c.id
      GROUP BY c.id, c.equipment_total_price_usd
    ), payment_by_invoice AS (
      SELECT p.invoice_id, SUM(p.amount_usd) AS paid_usd
      FROM payments p WHERE p.invoice_id IS NOT NULL GROUP BY p.invoice_id
    ), equipment_payment_by_invoice AS (
      SELECT linked_payment.invoice_id, SUM(ei.amount_usd) AS equipment_paid_usd
      FROM equipment_installments ei
      INNER JOIN payments linked_payment ON ei.notes LIKE CONCAT('%Paiement materiel: ', linked_payment.payment_reference, '%')
      WHERE ei.status = 'payee' AND linked_payment.invoice_id IS NOT NULL
      GROUP BY linked_payment.invoice_id
    ), subscription_by_contract AS (
      SELECT i.contract_id,
        SUM(LEAST(COALESCE(i.subscription_amount_usd, 0.00),
          GREATEST(COALESCE(pi.paid_usd, 0.00) - COALESCE(epi.equipment_paid_usd, 0.00), 0.00))) AS subscription_paid_usd
      FROM invoices i
      LEFT JOIN payment_by_invoice pi ON pi.invoice_id = i.id
      LEFT JOIN equipment_payment_by_invoice epi ON epi.invoice_id = i.id
      WHERE i.invoice_type = 'facture' AND i.status NOT IN ('brouillon','annulee')
      GROUP BY i.contract_id
    ), client_equipment AS (
      SELECT c.client_id, COUNT(*) AS contract_count,
        SUM(ebc.equipment_total_usd) AS equipment_total_usd,
        SUM(ebc.equipment_paid_usd) AS equipment_paid_usd,
        SUM(GREATEST(ebc.equipment_total_usd - ebc.equipment_paid_usd, 0.00)) AS equipment_remaining_usd
      FROM contracts c INNER JOIN equipment_by_contract ebc ON ebc.contract_id = c.id
      GROUP BY c.client_id
    ), client_subscription AS (
      SELECT c.client_id, SUM(COALESCE(sbc.subscription_paid_usd, 0.00)) AS subscription_paid_usd
      FROM contracts c LEFT JOIN subscription_by_contract sbc ON sbc.contract_id = c.id
      GROUP BY c.client_id
    )
    SELECT cl.id AS client_id, cl.client_code, cl.full_name AS client_name,
      COALESCE(ce.contract_count, 0) AS contract_count,
      COALESCE(cs.subscription_paid_usd, 0.00) AS subscription_paid_usd,
      COALESCE(ce.equipment_total_usd, 0.00) AS equipment_total_usd,
      COALESCE(ce.equipment_paid_usd, 0.00) AS equipment_paid_usd,
      COALESCE(ce.equipment_remaining_usd, 0.00) AS equipment_remaining_usd
    FROM clients cl
    LEFT JOIN client_equipment ce ON ce.client_id = cl.id
    LEFT JOIN client_subscription cs ON cs.client_id = cl.id
    ORDER BY cl.full_name, cl.id`);
  const totals = rows.reduce((sum, row) => {
    for (const key of ['subscription_paid_usd','equipment_total_usd','equipment_paid_usd','equipment_remaining_usd']) sum[key] += Number(row[key] || 0);
    return sum;
  }, { subscription_paid_usd:0, equipment_total_usd:0, equipment_paid_usd:0, equipment_remaining_usd:0 });
  res.json({ success:true, data:{ rows, totals } });
}));
router.get('/global.pdf', authenticate, allowRoles('admin'), asyncHandler(async(req,res)=>{
  const report=await collectGlobalReport();
  res.setHeader('Content-Type','application/pdf');
  res.setHeader('Content-Disposition',`attachment; filename="rapport-global-lwasivanet-${report.generatedAt.slice(0,10)}.pdf"`);
  res.setHeader('Cache-Control','no-store');
  const doc=renderGlobalReport(report,res);
  doc.on('error',error=>res.destroy(error));
}));
module.exports=router;
