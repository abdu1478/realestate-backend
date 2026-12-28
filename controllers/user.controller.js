const { isValidObjectId } = require("mongoose");
const { User } = require("../models/model");

const getMe = (req, res) => res.json(req.user);

const getFavourites = async (req, res) => {
  const { favourites } = await req.user.populate("favourites");
  res.json(favourites);
};

/** Adds with $addToSet or removes with $pull, then returns the updated list. */
const changeFavourites = (operator, message, readId) => async (req, res) => {
  const propertyId = readId(req);
  if (!isValidObjectId(propertyId)) return res.status(400).json({ message: "Invalid propertyId" });

  const user = await User.findByIdAndUpdate(req.user._id, { [operator]: { favourites: propertyId } }, { returnDocument: "after" })
    .populate("favourites")
    .lean();
  if (!user) return res.status(404).json({ message: "User not found" });

  res.json({ message, favourites: user.favourites });
};

module.exports = {
  getMe,
  getFavourites,
  addFavourite: changeFavourites("$addToSet", "Property added to favourites", (req) => req.body?.propertyId),
  removeFavourite: changeFavourites("$pull", "Property removed from favourites", (req) => req.params.propertyId),
};
