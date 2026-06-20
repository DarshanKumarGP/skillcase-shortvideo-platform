const express = require("express");
const { body, param, query: queryValidator } = require("express-validator");
const videoController = require("../controllers/videoController");
const authMiddleware = require("../middlewares/authMiddleware");
const optionalAuthMiddleware = require("../middlewares/optionalAuthMiddleware");
const validate = require("../middlewares/validate");

const router = express.Router();

router.post(
  "/",
  authMiddleware,
  [
    body("title").trim().notEmpty().withMessage("Title is required."),
    body("category").trim().notEmpty().withMessage("Category is required."),
    body("file_path").trim().notEmpty().withMessage("file_path is required."),
  ],
  validate,
  videoController.createVideo
);

router.get(
  "/",
  [queryValidator("category").optional().trim()],
  validate,
  videoController.getAllVideos
);

router.get(
  "/:id",
  optionalAuthMiddleware,
  [param("id").isUUID().withMessage("Invalid video id.")],
  validate,
  videoController.getVideoById
);

module.exports = router;
