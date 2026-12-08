const router = require('express').Router();
const {rateLimit} = require('express-rate-limit');
const {authenticate,allowRoles} = require('../middleware/auth');
const wrap = require('../utils/async-handler');
const {query} = require('../config/database');
const {validateEvent} = require('../utils/analytics-input');
router.post('/events', rateLimit({windowMs:60000,limit:120,standardHeaders:true,legacyHeaders:false}), wrap(async(req,res)=>{
  const values = validateEvent(req.body);
  await query('INSERT IGNORE INTO site_analytics_events (event_id, event_type, page, target) VALUES (?, ?, ?, ?)',values);
  res.status(202).json({success:true});
}));
router.get('/summary',authenticate,allowRoles('admin','manager'),wrap(async(req,res)=>{
  const days = [7,30,90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
  const since = `DATE_SUB(DATE(UTC_TIMESTAMP()), INTERVAL ? DAY)`;
  const [totals,daily,actions,pages] = await Promise.all([
    query(`SELECT COUNT(CASE WHEN event_type = 'page_view' THEN 1 END) AS views, COUNT(CASE WHEN event_type = 'click' THEN 1 END) AS clicks FROM site_analytics_events WHERE created_at >= ${since}`,[days-1]),
    query(`SELECT DATE(created_at) AS day, SUM(event_type = 'page_view') AS views, SUM(event_type = 'click') AS clicks FROM site_analytics_events WHERE created_at >= ${since} GROUP BY DATE(created_at) ORDER BY day`,[days-1]),
    query(`SELECT target, COUNT(*) AS count FROM site_analytics_events WHERE created_at >= ${since} AND event_type = 'click' GROUP BY target ORDER BY count DESC`,[days-1]),
    query(`SELECT page, COUNT(*) AS count FROM site_analytics_events WHERE created_at >= ${since} AND event_type = 'page_view' GROUP BY page ORDER BY count DESC`,[days-1])
  ]);
  res.json({success:true,data:{days,totals:totals[0],daily,actions,pages}});
}));
module.exports = router;
