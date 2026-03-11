const express = require("express");
const router = express.Router();
const { z } = require("zod");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const { adminModel, courseModel } = require("../db");
const { JWT_ADMIN_PASSWORD } = require("../config");
const adminMiddleware = require("../middlewares/admin");

router.post("/signup", async (req, res) => {
  try {
    const requiredBody = z.object({
      email: z.string().email(),
      firstName: z.string().min(3).max(30),
      lastName: z.string().min(3).max(30),
      password: z
        .string()
        .min(8, "Password must be at least 8 characters.")
        .max(50),
      // .uppercase(),
    });

    const { success, error, data } = requiredBody.safeParse(req.body);

    if (!success) {
      return res.json({
        message: "Incorrect Format!",
        error: error.errors,
      });
    }

    const { email, password, lastName, firstName } = data;
    const existingAdmin = await adminModel.findOne({ email });

    if (existingAdmin) {
      return res.status(400).json({
        message: "Admin already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 5);

    await adminModel.create({
      email,
      password: hashedPassword,
      firstName,
      lastName,
    });

    res.json({
      message: "Signed up Successfully ",
    });
  } catch (error) {
    res.status(500).json({
      message: "Internal server error",
    });
  }
});

router.post("/signin", async (req, res) => {
  try {
    const requiredBody = z.object({
      email: z.string().email(),
      password: z.string().min(8).max(30),
    });

    const { success, error, data } = requiredBody.safeParse(req.body);

    if (!success) {
      return res.status(400).json({
        message: "Invalid format",
        error: error.errors,
      });
    }

    const { email, password } = data;

    const admin = await adminModel.findOne({ email });

    if (!admin) {
      return res.status(404).json({
        message: "Admin does not exist",
      });
    }

    const passwordMatch = await bcrypt.compare(password, admin.password);

    if (!passwordMatch) {
      return res.status(403).json({
        message: "Invalid credentials",
      });
    }

    const token = jwt.sign({ id: admin._id }, JWT_ADMIN_PASSWORD);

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

router.post("/course", adminMiddleware, async (req, res) => {
  try {
    const adminId = req.userId;
    const { title, description, price, imageUrl } = req.body;

    const course = await courseModel.create({
      title,
      description,
      price,
      imageUrl,
      creatorId: adminId,
    });
    res.json({
      message: "created course",
      courseId: course._id,
    });
  } catch (error) {
    res.status(500).json({
      message: "Internal server error",
    });
  }
});

router.get("/course/bulk", adminMiddleware, async (req, res) => {
  try {
    const adminId = req.userId;

    const courses = await courseModel
      .find({
        creatorId: adminId,
      })
      .lean();
    res.status(200).json({
      message: "Courses fetched successfully",
      courses,
    });
  } catch (error) {
    res.status(500).json({
      message: "Internal server error",
    });
  }
});

router.put("/course", adminMiddleware, async (req, res) => {
  try {
    const adminId = req.userId;
    const { title, description, price, imageUrl, courseId } = req.body;
    const course = await courseModel.findOneAndUpdate(
      {
        _id: courseId,
        creatorId: adminId,
      },
      {
        title,
        description,
        price,
        imageUrl,
      },
      {
        new: true,
      },
    );

    res.json({
      message: "Updated the course",
      courseId: course._id,
    });
  } catch (error) {
    res.status(500).json({
      message: "Internal server error",
    });
  }
});
router.delete("/course", adminMiddleware, async (req, res) => {
  try {
    const adminId = req.userId;
    const { courseId } = req.body;
    const deletedCourse = await courseModel.findOneAndDelete({
      _id: courseId,
      creatorId: adminId,
    });
    if (!deletedCourse) {
      return res.status(404).json({
        message: "Course not found or you are not authorized",
      });
    }
    res
      .status(200)
      .json({ message: "Deleted successfully", course: deletedCourse });
  } catch (error) {
    res.status(500).json({
      message: "Internal server error",
    });
  }
});

module.exports = router;
