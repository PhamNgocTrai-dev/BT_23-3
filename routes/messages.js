var express = require("express");
var router = express.Router();
let { checkLogin } = require('../utils/authHandler');
let { uploadImage } = require('../utils/uploadHandler');
let messageController = require("../controllers/messages");

// GET /: lấy message cuối cùng của mỗi user mà user hiện tại nhắn tin hoặc user khác nhắn cho user hiện tại
router.get("/", checkLogin, async function (req, res, next) {
  try {
    let result = await messageController.GetLastMessages(req.userId);
    res.send(result);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

// GET /:userID : lấy toàn toàn bộ message from: user hiện tại, to :userID và from: userID và to:user hiện tại
router.get("/:userID", checkLogin, async function (req, res, next) {
  try {
    let result = await messageController.GetMessagesBetweenUsers(req.userId, req.params.userID);
    res.send(result);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

// POST /: post nội dung bao gồm:
// - nếu có chứa file thì type là file, content là URL dẫn đến file
// - nếu là text thì type là text và content là nội dung gửi
// - to: userID sẽ gửi đến
router.post("/", checkLogin, uploadImage.single('file'), async function (req, res, next) {
  try {
    let to = req.body.to;
    let from = req.userId;
    let content, type;

    if (req.file) {
      type = "file";
      content = "/upload/" + req.file.filename;
    } else {
      type = "text";
      content = req.body.content;
    }

    if (!to || !content) {
        return res.status(400).send({ message: "to and content are required" });
    }

    let result = await messageController.CreateMessage(from, to, content, type);
    res.send(result);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

module.exports = router;
