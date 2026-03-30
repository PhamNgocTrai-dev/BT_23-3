const messageModel = require("../schemas/messages");
const mongoose = require("mongoose");

module.exports = {
  CreateMessage: async function (from, to, content, type) {
    let newItem = new messageModel({
      from: from,
      to: to,
      contentMessage: {
        type: type,
        content: content
      }
    });
    await newItem.save();
    return newItem;
  },

  GetMessagesBetweenUsers: async function (userId1, userId2) {
    return await messageModel.find({
      $or: [
        { from: userId1, to: userId2 },
        { from: userId2, to: userId1 }
      ]
    }).sort({ createdAt: 1 });
  },

  GetLastMessages: async function (currentUserId) {
    const uid = new mongoose.Types.ObjectId(currentUserId);
    return await messageModel.aggregate([
      {
        $match: {
          $or: [
            { from: uid },
            { to: uid }
          ]
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ["$from", uid] },
              "$to",
              "$from"
            ]
          },
          lastMessage: { $first: "$$ROOT" }
        }
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "otherUser"
        }
      },
      {
        $unwind: "$otherUser"
      },
      {
          $project: {
              _id: 0,
              otherUser: {
                  _id: 1,
                  username: 1,
                  fullName: 1,
                  avatarUrl: 1
              },
              lastMessage: 1
          }
      },
      {
          $sort: { "lastMessage.createdAt": -1 }
      }
    ]);
  }
};
