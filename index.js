require("dotenv").config();
const express = require("express");
const app = express();
const mongoose = require("mongoose");

const userRouter = require("./routes/user.routes");
const courseRouter = require("./routes/course.routes");
const adminRouter = require("./routes/admin.routes");

app.use(express.json());
app.use("/api/v1/user", userRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/course", courseRouter);

async function main() {
  await mongoose.connect(process.env.MONGO_URL);
  app.listen(3000, () => {
    console.log("App is listening on port: " + 3000);
  });
}

main();
