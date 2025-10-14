export default function handler(req, res) {
  res.status(200).json({
    status: "ok",
    message: "iTrackHabit Backend API",
    timestamp: new Date().toISOString(),
  });
}
