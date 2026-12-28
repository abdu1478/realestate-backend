const express = require("express");
const { addFavourite, removeFavourite, getFavourites, getMe } = require("../controllers/user.controller");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.get("/auth/me", protect, getMe);
router.post("/users/favourites", protect, addFavourite);
router.delete("/users/favourites/:propertyId", protect, removeFavourite);
router.get("/users/favourites", protect, getFavourites);

module.exports = router;
