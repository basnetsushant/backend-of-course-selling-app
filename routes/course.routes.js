const express = require("express");
const userMiddleware = require("../middlewares/user");
const { purchaseModel, courseModel } = require("../db");
const router = express.Router();
const { z } = require("zod");

router.post("/purchase", userMiddleware, async (req, res) => {
  const userId = req.userId;
  const purchaseSchema = z.object({
    courseId: z.string().min(1),
  });
  const { success, data, error } = purchaseSchema.safeParse(req.body);
  if (!success)
    return res
      .status(400)
      .json({ message: "Invalid courseId", error: error.errors });

  const { courseId } = data;

  const existingPurchase = await purchaseModel.findOne({ userId, courseId });
  if (existingPurchase) {
    return res.status(400).json({ message: "Course already purchased" });
  }
  await purchaseModel.create({
    userId,
    courseId,
  });
  res.status(201).json({ message: "Course bought successfully", courseId });
});

router.get("/preview", async (req, res) => {
  const courses = await courseModel.find({});
  res.json({
    courses,
  });
});

module.exports = router;
