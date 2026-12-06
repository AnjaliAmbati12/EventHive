
const express = require("express");
const Event = require("../models/Event");
const { protect, organizerOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// GET ALL EVENTS
router.get("/", async (req, res) => {
  try {
    const events = await Event.find().populate("organizer", "name email");
    res.json(events);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET MY REGISTERED EVENTS
// IMPORTANT: Keep this before /:id
router.get("/my/registrations", protect, async (req, res) => {
  try {
    const events = await Event.find({
      registrations: req.user.id,
    }).populate("organizer", "name email");

    res.json(events);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET SINGLE EVENT
router.get("/:id", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate("organizer", "name email")
      .populate("registrations", "name email");

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    res.json(event);
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch event" });
  }
});

// CREATE EVENT (ORGANIZER ONLY)
router.post("/", protect, organizerOnly, async (req, res) => {
  try {
    const { title, description, category, date, time, venue } = req.body;

    if (!title || !description || !category || !date || !time || !venue) {
      return res.status(400).json({ message: "Please fill all fields" });
    }

    const event = await Event.create({
      title,
      description,
      category,
      date,
      time,
      venue,
      organizer: req.user.id,
    });

    res.status(201).json(event);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// UPDATE EVENT (OWNER ONLY)
router.put("/:id", protect, organizerOnly, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not your event" });
    }

    const { title, description, category, date, time, venue } = req.body;

    event.title = title ?? event.title;
    event.description = description ?? event.description;
    event.category = category ?? event.category;
    event.date = date ?? event.date;
    event.time = time ?? event.time;
    event.venue = venue ?? event.venue;

    await event.save();

    res.json({ message: "Event updated successfully", event });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE EVENT (OWNER ONLY)
router.delete("/:id", protect, organizerOnly, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    if (event.organizer.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not your event" });
    }

    await event.deleteOne();

    res.json({ message: "Event deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// REGISTER FOR AN EVENT
router.post("/:id/register", protect, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Only students can register for events",
      });
    }

    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const alreadyRegistered = event.registrations.some(
      (userId) => userId.toString() === req.user.id
    );

    if (alreadyRegistered) {
      return res.status(400).json({
        message: "Already registered for this event",
      });
    }

    event.registrations.push(req.user.id);
    await event.save();

    res.json({ message: "Event registration successful" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// CANCEL EVENT REGISTRATION
router.delete("/:id/register", protect, async (req, res) => {
  try {
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Only students can cancel registrations",
      });
    }

    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const isRegistered = event.registrations.some(
      (userId) => userId.toString() === req.user.id
    );

    if (!isRegistered) {
      return res.status(400).json({
        message: "You are not registered for this event",
      });
    }

    event.registrations.pull(req.user.id);
    await event.save();

    res.json({ message: "Registration cancelled successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
