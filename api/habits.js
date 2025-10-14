export default function handler(req, res) {
  // Enable CORS
  res.setHeader("Access-Control-Allow-Credentials", true);
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,OPTIONS,PATCH,DELETE,POST,PUT"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  // Mock data for now
  const mockHabits = [
    {
      id: "1",
      name: "Drink Water",
      description: "Stay hydrated",
      target_value: 8,
      category: "Health",
      color: "#4CAF50",
      is_time_based: false,
      created_at: new Date().toISOString(),
    },
    {
      id: "2",
      name: "Exercise",
      description: "Daily workout",
      target_value: 30,
      category: "Fitness",
      color: "#2196F3",
      is_time_based: true,
      created_at: new Date().toISOString(),
    },
  ];

  if (req.method === "GET") {
    res.status(200).json(mockHabits);
  } else if (req.method === "POST") {
    const newHabit = {
      id: Date.now().toString(),
      ...req.body,
      created_at: new Date().toISOString(),
    };
    res.status(201).json(newHabit);
  } else {
    res.status(405).json({ error: "Method not allowed" });
  }
}
