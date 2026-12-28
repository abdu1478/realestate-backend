const { isValidObjectId } = require("mongoose");
const { UserMessage } = require("../models/model");

const submitMessage = async (req, res) => {
  const { fullName, email, phone, message, subject, propertyId, sourcePage } = req.body ?? {};

  const userMessage = new UserMessage({
    fullName,
    email,
    phone,
    message,
    subject: subject || "General Inquiry",
    sourcePage: sourcePage || "Contact Us Page",
    propertyId: propertyId && isValidObjectId(propertyId) ? propertyId : undefined,
    ipAddress: req.ip,
    userAgent: req.headers["user-agent"],
  });

  const invalid = userMessage.validateSync();
  if (invalid) {
    return res.status(400).json({ success: false, message: Object.values(invalid.errors)[0].message });
  }

  await userMessage.save();
  // The stored copy holds the sender's IP address, so it is not sent back.
  res.status(201).json({ success: true, message: "Message submitted successfully" });
};

module.exports = { submitMessage };
