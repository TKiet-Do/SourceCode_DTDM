const express = require('express');
const { getDb } = require('../config/db');
const { requireAuth, requireLecturerView } = require('../middleware/auth');
const { buildPublicUser } = require('../services/authService');

const router = express.Router();

router.get('/me', requireAuth, async (req, res) => {
  try {
    const dbUser = await getDb().collection('users').findOne(
      { email: req.user.email },
      { projection: { password: 0 } }
    );
    if (!dbUser) return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    res.json({ user: buildPublicUser(dbUser) });
  } catch {
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

router.get('/stats/lecturer', requireAuth, requireLecturerView, async (req, res) => {
  try {
    const db = getDb();
    const canViewAll = req.user.role === 'admin' || req.user.permission === 'view';
    const sessionMatch = canViewAll ? {} : { lecturerEmail: req.user.email };
    const now = new Date();

    const sessionSummaryAgg = await db.collection('sessions').aggregate([
      { $match: sessionMatch },
      {
        $group: {
          _id: null,
          totalSessions: { $sum: 1 },
          openSessions: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$status', 'open'] }, { $gt: ['$endsAt', now] }] },
                1,
                0
              ]
            }
          }
        }
      }
    ]).toArray();

    const totalSessions = sessionSummaryAgg[0] ? sessionSummaryAgg[0].totalSessions : 0;
    const openSessions = sessionSummaryAgg[0] ? sessionSummaryAgg[0].openSessions : 0;

    const attOverviewAgg = await db.collection('sessions').aggregate([
      { $match: sessionMatch },
      {
        $lookup: {
          from: 'attendance',
          localField: '_id',
          foreignField: 'sessionId',
          as: 'att'
        }
      },
      { $unwind: '$att' },
      {
        $group: {
          _id: null,
          totalAttendance: { $sum: 1 },
          distinctMssv: { $addToSet: '$att.mssv' }
        }
      }
    ]).toArray();

    const totalAttendance = attOverviewAgg[0] ? attOverviewAgg[0].totalAttendance : 0;
    const distinctStudents = attOverviewAgg[0] ? attOverviewAgg[0].distinctMssv.length : 0;
    const avgStudentsPerSession = totalSessions > 0
      ? Math.round((totalAttendance / totalSessions) * 10) / 10
      : 0;

    const vnDayFmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const days = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now.getTime() - offset * 86400000);
      const iso = vnDayFmt.format(d);
      const parts = iso.split('-');
      days.push({
        key: iso,
        label: `${parts[2]}/${parts[1]}`,
        date: `${parts[2]}/${parts[1]}/${parts[0]}`,
        count: 0
      });
    }
    const oldestStart = new Date(now.getTime() - 8 * 86400000);

    const dailyAgg = await db.collection('sessions').aggregate([
      { $match: sessionMatch },
      {
        $lookup: {
          from: 'attendance',
          let: { sid: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$sessionId', '$$sid'] },
                    { $gte: ['$scannedAt', oldestStart] }
                  ]
                }
              }
            }
          ],
          as: 'att'
        }
      },
      { $unwind: '$att' },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$att.scannedAt',
              timezone: 'Asia/Ho_Chi_Minh'
            }
          },
          count: { $sum: 1 }
        }
      }
    ]).toArray();

    const dayMap = new Map(dailyAgg.map(item => [item._id, item.count]));
    const last7Days = days.map(d => ({
      date: d.date,
      label: d.label,
      count: dayMap.get(d.key) || 0
    }));

    const recentSessions = await db.collection('sessions').aggregate([
      { $match: sessionMatch },
      { $sort: { startedAt: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'attendance',
          localField: '_id',
          foreignField: 'sessionId',
          as: 'att'
        }
      },
      {
        $project: {
          _id: 1,
          className: 1,
          classCode: 1,
          startedAt: 1,
          endsAt: 1,
          status: 1,
          attendanceCount: { $size: '$att' }
        }
      }
    ]).toArray();

    const latestAttendance = await db.collection('sessions').aggregate([
      { $match: sessionMatch },
      {
        $lookup: {
          from: 'attendance',
          localField: '_id',
          foreignField: 'sessionId',
          as: 'att'
        }
      },
      { $unwind: '$att' },
      { $sort: { 'att.scannedAt': -1 } },
      { $limit: 8 },
      {
        $project: {
          _id: 0,
          mssv: '$att.mssv',
          name: '$att.name',
          className: '$className',
          classCode: '$classCode',
          scannedAt: '$att.scannedAt'
        }
      }
    ]).toArray();

    const latestSession = recentSessions[0]
      ? {
          className: recentSessions[0].className,
          classCode: recentSessions[0].classCode,
          startedAt: recentSessions[0].startedAt
        }
      : null;

    const riskAgg = await db.collection('sessions').aggregate([
      { $match: sessionMatch },
      {
        $lookup: {
          from: 'attendance',
          localField: '_id',
          foreignField: 'sessionId',
          as: 'att'
        }
      },
      { $unwind: '$att' },
      {
        $group: {
          _id: null,
          lowRisk: { $sum: { $cond: [{ $eq: [{ $ifNull: ['$att.riskLevel', 'low'] }, 'low'] }, 1, 0] } },
          mediumRisk: { $sum: { $cond: [{ $eq: ['$att.riskLevel', 'medium'] }, 1, 0] } },
          highRisk: { $sum: { $cond: [{ $eq: ['$att.riskLevel', 'high'] }, 1, 0] } },
          onTimeCount: { $sum: { $cond: [{ $ne: ['$att.punctuality', 'late'] }, 1, 0] } },
          avgLivenessMs: { $avg: '$att.livenessLatencyMs' }
        }
      }
    ]).toArray();

    const riskRow = riskAgg[0] || {};
    const riskSummary = {
      low: riskRow.lowRisk || 0,
      medium: riskRow.mediumRisk || 0,
      high: riskRow.highRisk || 0
    };
    const punctualityRate = totalAttendance > 0
      ? Math.round(((riskRow.onTimeCount || 0) / totalAttendance) * 100)
      : 100;
    const avgLivenessLatencyMs = typeof riskRow.avgLivenessMs === 'number'
      ? Math.round(riskRow.avgLivenessMs)
      : null;

    res.json({
      totalSessions,
      totalAttendance,
      distinctStudents,
      openSessions,
      avgStudentsPerSession,
      last7Days,
      recentSessions,
      latestAttendance,
      latestSession,
      riskSummary,
      punctualityRate,
      avgLivenessLatencyMs
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Lỗi hệ thống.' });
  }
});

module.exports = router;
