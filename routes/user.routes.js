const express = require("express");
const router = express.Router();
const { JWT_USER_PASSWORD } = require("../config.js");
const { z } = require("zod");
const { userModel, purchaseModel, courseModel } = require("../db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const userMiddleware = require("../middlewares/user");

// const { Router } = require("express");
router.post("/signup", async (req, res) => {
  try {
    const requiredBody = z.object({
      email: z.string().email(),
      password: z.string().min(8).max(30),
      firstName: z.string().min(3).max(30),
      lastName: z.string().min(3).max(30),
    });

    const { success, error, data } = requiredBody.safeParse(req.body);

    if (!success) {
      return res.status(400).json({
        message: "Invalid format",
        error: error.errors,
      });
    }

    const { email, password, firstName, lastName } = data;

    const existingUser = await userModel.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "User alrady exists.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 5);

    await userModel.create({
      email,
      password: hashedPassword,
      firstName,
      lastName,
    });

    res.json({
      message: "Signed up Succesfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Internal server error",
      error,
    });
  }
});
router.post("/signin", async (req, res) => {
  try {
    const signinSchema = z.object({
      email: z.string().email(),
      password: z.string().min(8).max(30),
    });
    const { success, error, data } = signinSchema.safeParse(req.body);

    if (!success) {
      return res.status(400).json({
        message: "Incorrect Format",
        error: error.errors,
      });
    }
    const { email, password } = data;

    const user = await userModel.findOne({ email });

    if (!user) {
      return res.status(400).json({
        message: "User does not exist",
      });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      return res.status(400).json({
        message: "Incorrect credentials",
      });
    }

    const token = jwt.sign({ userId: user._id }, JWT_USER_PASSWORD);

    res.json({
      message: "Signed in successfully",
      token,
    });
  } catch (error) {
    res.status(500).json({
      message: "Internal server error",
    });
  }
});

router.get("/purchases", userMiddleware, async (req, res) => {
  const userId = req.userId;

  const purchases = await purchaseModel.find({
    userId,
  });

  const coursesData = await courseModel.find({
    _id: { $in: purchases.map((x) => x.courseId) },
  });
  res.status(201).json({ purchases, coursesData });
});

module.exports = router;
