const { isValidObjectId } = require("mongoose");
const { Property, Agent, Testimonial } = require("../models/model");
const { cached } = require("../utils/cache");

const MAX_LIMIT = 50;
// A fixed order, so a listing cannot appear on two pages or on none.
const ORDER = { featured: -1, createdAt: -1, _id: -1 };

const send = (res, body) => res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=600").json(body);

const toInt = (value, fallback) => {
  const n = parseInt(value, 10);
  return n > 0 ? n : fallback;
};

const getAllProperties = async (req, res) => {
  const page = toInt(req.query.page, 1);
  const limit = Math.min(MAX_LIMIT, toInt(req.query.limit, 14));

  send(res, await cached(`properties:${page}:${limit}`, async () => {
    const [data, total] = await Promise.all([
      Property.find().sort(ORDER).skip((page - 1) * limit).limit(limit).lean(),
      Property.countDocuments(),
    ]);
    return { data, total, page, limit };
  }));
};

const getFeaturedProperties = async (req, res) => {
  send(res, await cached("featured", () => Property.find().sort(ORDER).limit(3).lean()));
};

const getAgents = async (req, res) => {
  send(res, await cached("agents", () => Agent.find().limit(MAX_LIMIT).lean()));
};

const getTestimonials = async (req, res) => {
  send(res, await cached("testimonials", () => Testimonial.find().limit(3).lean()));
};

const getById = (Model, name) => async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) return res.status(400).json({ message: `Invalid ${name} ID` });

  const doc = await cached(`${name}:${id}`, () => Model.findById(id).lean());
  if (!doc) return res.status(404).json({ message: `This ${name} does not exist` });
  send(res, doc);
};

module.exports = {
  getAllProperties,
  getFeaturedProperties,
  getPropertyById: getById(Property, "property"),
  getAgents,
  getAgentById: getById(Agent, "agent"),
  getTestimonials,
};
