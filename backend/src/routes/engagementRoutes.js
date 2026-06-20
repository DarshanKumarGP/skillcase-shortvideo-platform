const express = require("express");
const { body, param } = require("express-validator");
const engagementController = require("../controllers/engagementController");
const authMiddleware = require("../middlewares/authMiddleware");
const validate = require("../middlewares/validate");

// mergeParams lets this router read :id from the parent mount path (/videos/:id/...)
const router = express.Router({ mergeParams: true });

const videoIdValidation = [param("id").isUUID().withMessage("Invalid video id.")];

router.post(
  "/:id/like",
  authMiddleware,
  videoIdValidation,
  validate,
  engagementController.likeVideo
);

router.delete(
  "/:id/like",
  authMiddleware,
  videoIdValidation,
  validate,
  engagementController.unlikeVideo
);

router.post(
  "/:id/comment",
  authMiddleware,
  [
    ...videoIdValidation,
    body("content").trim().notEmpty().withMessage("Comment content is required."),
  ],
  validate,
  engagementController.addComment
);

router.get(
  "/:id/comments",
  videoIdValidation,
  validate,
  engagementController.getComments
);

router.post(
  "/:id/bookmark",
  authMiddleware,
  videoIdValidation,
  validate,
  engagementController.bookmarkVideo
);

module.exports = router;
