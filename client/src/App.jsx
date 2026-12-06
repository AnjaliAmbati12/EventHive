
import { useEffect, useMemo, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const categories = [
  "All",
  "Technical",
  "Cultural",
  "Workshop",
  "Sports",
  "Other",
];

const emptyEvent = {
  title: "",
  description: "",
  category: "Technical",
  date: "",
  time: "",
  venue: "",
};

function App() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showAuth, setShowAuth] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  const [showEventForm, setShowEventForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [eventForm, setEventForm] = useState(emptyEvent);
  const [eventMessage, setEventMessage] = useState("");
  const [eventLoading, setEventLoading] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
const [registrationsLoading, setRegistrationsLoading] = useState(false);
const [registrationsError, setRegistrationsError] = useState("");

  
  const isOrganizer = user?.role === "organizer";

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/events`);

      if (!response.ok) {
        throw new Error("Unable to load events.");
      }

      const data = await response.json();
      setEvents(data);
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  // Initial event loading when the application opens
  // eslint-disable-next-line react-hooks/set-state-in-effect
  fetchEvents();
  }, []);

  const filteredEvents = useMemo(() => {
    return events.filter((event) => {
      const matchesSearch =
        event.title?.toLowerCase().includes(search.toLowerCase()) ||
        event.description?.toLowerCase().includes(search.toLowerCase()) ||
        event.venue?.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        activeCategory === "All" ||
        event.category?.toLowerCase() === activeCategory.toLowerCase();

      return matchesSearch && matchesCategory;
    });
  }, [events, search, activeCategory]);

  const formatDate = (date) => {
    if (!date) return "Date to be announced";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const openAuth = (mode) => {
    setAuthMode(mode);
    setShowAuth(true);
    setAuthError("");
    setName("");
    setEmail("");
    setPassword("");
  };

  const closeAuth = () => {
    setShowAuth(false);
    setAuthError("");
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    const endpoint = authMode === "register" ? "register" : "login";

    const requestBody =
      authMode === "register"
        ? { name, email, password }
        : { email, password };

    try {
      const response = await fetch(`${API_URL}/auth/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Authentication failed.");
      }

      if (authMode === "register") {
        alert("Registration successful! Please log in.");
        setAuthMode("login");
        setName("");
        setPassword("");
      } else {
        if (!data.token || !data.user) {
          throw new Error("Invalid login response.");
        }

        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        setUser(data.user);
        closeAuth();
      }
    } catch (err) {
      setAuthError(err.message || "Something went wrong.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setEventMessage("");
    setShowEventForm(false);
  };

  const openCreateForm = () => {
    setEditingId(null);
    setEventForm(emptyEvent);
    setEventMessage("");
    setShowEventForm(true);
  };

  const openEditForm = (event) => {
    setEditingId(event._id);
    setEventForm({
      title: event.title || "",
      description: event.description || "",
      category: event.category || "Technical",
      date: event.date ? event.date.slice(0, 10) : "",
      time: event.time || "",
      venue: event.venue || "",
    });
    setEventMessage("");
    setShowEventForm(true);
  };

  const handleEventFormChange = (e) => {
    const { name, value } = e.target;

    setEventForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // CREATE OR UPDATE EVENT
  const handleSaveEvent = async (e) => {
    e.preventDefault();

    const authToken = localStorage.getItem("token");

    if (!authToken) {
      setEventMessage("Please log in again. Your session is missing.");
      return;
    }

    setEventLoading(true);
    setEventMessage("");

    try {
      const endpoint = editingId
        ? `${API_URL}/events/${editingId}`
        : `${API_URL}/events`;

      const response = await fetch(endpoint, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(eventForm),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || `Server error: ${response.status}`
        );
      }

      setEventMessage(
        editingId
          ? "Event updated successfully!"
          : "Event created successfully!"
      );

      setShowEventForm(false);
      setEditingId(null);
      setEventForm(emptyEvent);

      await fetchEvents();
    } catch (err) {
      console.error("Event save error:", err);
      setEventMessage(err.message || "Unable to save event.");
    } finally {
      setEventLoading(false);
    }
  };


  // DELETE EVENT
  const handleDeleteEvent = async (eventId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this event?"
    );

    if (!confirmed) return;

    try {
      const authToken = localStorage.getItem("token");

      const response = await fetch(`${API_URL}/events/${eventId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete event.");
      }

      setEventMessage("Event deleted successfully!");
      setSelectedEvent(null);
      await fetchEvents();
    } catch (err) {
      alert(err.message);
    }
  };

  // VIEW REGISTERED STUDENTS
  const handleViewRegistrations = async (eventId) => {
    setRegistrationsLoading(true);
    setRegistrationsError("");
    setSelectedEvent(null);

    try {
      const authToken = localStorage.getItem("token");

      if (!authToken) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(`${API_URL}/events/${eventId}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to fetch registered students."
        );
      }

      setSelectedEvent(data);
    } catch (err) {
      setRegistrationsError(err.message);
    } finally {
      setRegistrationsLoading(false);
    }
  };


  // STUDENT EVENT REGISTRATION
  const handleRegistration = async (eventId, alreadyRegistered) => {
    if (!user) {
      openAuth("login");
      return;
    }

    if (isOrganizer) {
      alert("Organizer accounts cannot register for events.");
      return;
    }

    try {
      const authToken = localStorage.getItem("token");

      const response = await fetch(
        `${API_URL}/events/${eventId}/register`,
        {
          method: alreadyRegistered ? "DELETE" : "POST",
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      alert(
        alreadyRegistered
          ? "Registration cancelled successfully."
          : "You have registered successfully!"
      );

      await fetchEvents();
    } catch (err) {
      alert(err.message);
    }
  };

  const isRegistered = (event) => {
    if (!user) return false;

    return (event.registrations || []).some((registration) => {
      const registeredId =
        typeof registration === "object"
          ? registration._id
          : registration;

      return String(registeredId) === String(user.id);
    });
  };

  return (
    <div className="app">
      <header className="navbar">
        <a href="#home" className="brand">
          <span className="brand-icon">E</span>
          <span>
            Event<span className="brand-highlight">Hive</span>
          </span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#events">Explore Events</a>
          <a href="#about">About</a>
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <span className="welcome-user">
                Hi, {user.name || "User"}
                {isOrganizer ? " (Organizer)" : " (Student)"}
              </span>

              <button className="signup-btn" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                className="login-btn"
                onClick={() => openAuth("login")}
              >
                Login
              </button>

              <button
                className="signup-btn"
                onClick={() => openAuth("register")}
              >
                Get Started
              </button>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <div className="hero-tag">
              <span>✦</span> YOUR CAMPUS, YOUR COMMUNITY
            </div>

            <h1>
              Discover Events.
              <br />
              <span>Make Memories.</span>
            </h1>

            <p>
              Find exciting campus events, connect with people,
              and make every college moment count.
            </p>

            <div className="hero-buttons">
              <a href="#events" className="primary-btn">
                Explore Events <span>→</span>
              </a>

              <a href="#about" className="secondary-btn">
                Learn More
              </a>
            </div>

            <div className="hero-stats">
              <div>
                <strong>{events.length}+</strong>
                <span>Events</span>
              </div>

              <div>
                <strong>Campus</strong>
                <span>Community</span>
              </div>

              <div>
                <strong>One</strong>
                <span>Platform</span>
              </div>
            </div>
          </div>

          <div className="hero-visual">
            <div className="visual-glow"></div>

            <div className="event-illustration">
              <div className="illustration-top">✦ CAMPUS LIFE ✦</div>
              <div className="illustration-emoji">🎓</div>
              <h2>Make It Happen!</h2>
              <p>Discover • Participate • Celebrate</p>

              <div className="illustration-bottom">
                <span>✦</span>
                <span>✦</span>
                <span>✦</span>
                <span>✦</span>
                <span>✦</span>
              </div>
            </div>

            <div className="floating-card floating-one">
              <span>🎉</span> Exciting Events
            </div>

            <div className="floating-card floating-two">
              <span>🤝</span> Meet New People
            </div>
          </div>
        </section>

        <section className="events-section" id="events">
          <div className="section-heading">
            <div>
              <span className="section-label">WHAT'S HAPPENING?</span>
              <h2>Explore Campus Events</h2>
              <p>
                Find something exciting happening around your campus.
              </p>
            </div>

            <span className="event-count">
              {events.length} Events Available
            </span>
          </div>

          {user && isOrganizer && (
            <div className="organizer-panel">
              <div>
                <h3>Organizer Dashboard</h3>
                <p>Create and manage your campus events.</p>
              </div>

              <button
                type="button"
                className="signup-btn"
                onClick={openCreateForm}
              >
                + Create Event
              </button>
            </div>
          )}

          {eventMessage && (
            <p className="event-message">{eventMessage}</p>
          )}
          
          {registrationsLoading && (
  <div className="message-box">
    Loading registered students...
  </div>
)}

{registrationsError && (
  <div className="message-box error-message">
    {registrationsError}
  </div>
)}

{selectedEvent && (
  <div className="event-form-panel">
    <h3>Registered Students</h3>
    <h4>{selectedEvent.title}</h4>

    <p>
      Total Registrations: {selectedEvent.registrations?.length || 0}
    </p>

    {selectedEvent.registrations?.length > 0 ? (
      <table>
        <thead>
          <tr>
            <th>Sl. No.</th>
            <th>Student Name</th>
            <th>Email Address</th>
          </tr>
        </thead>

        <tbody>
          {selectedEvent.registrations.map((student, index) => (
            <tr key={student._id}>
              <td>{index + 1}</td>
              <td>{student.name}</td>
              <td>{student.email}</td>
            </tr>
          ))}
        </tbody>
      </table>
    ) : (
      <p>No students have registered for this event yet.</p>
    )}

    <button
      className="login-btn"
      onClick={() => setSelectedEvent(null)}
    >
      Close
    </button>
  </div>
)}

          {showEventForm && isOrganizer && (
            <div className="event-form-panel">
              <h3>{editingId ? "Edit Event" : "Create New Event"}</h3>

              <form onSubmit={handleSaveEvent} className="event-form">
                <label>Event Title</label>
                <input
                  name="title"
                  value={eventForm.title}
                  onChange={handleEventFormChange}
                  placeholder="Enter event title"
                  required
                />

                <label>Description</label>
                <textarea
                  name="description"
                  value={eventForm.description}
                  onChange={handleEventFormChange}
                  placeholder="Describe your event"
                  required
                />

                <label>Category</label>
                <select
                  name="category"
                  value={eventForm.category}
                  onChange={handleEventFormChange}
                >
                  {categories
                    .filter((c) => c !== "All")
                    .map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                </select>

                <label>Date</label>
                <input
                  type="date"
                  name="date"
                  value={eventForm.date}
                  onChange={handleEventFormChange}
                  required
                />

                <label>Time</label>
                <input
                  type="time"
                  name="time"
                  value={eventForm.time}
                  onChange={handleEventFormChange}
                  required
                />

                <label>Venue</label>
                <input
                  name="venue"
                  value={eventForm.venue}
                  onChange={handleEventFormChange}
                  placeholder="Enter event venue"
                  required
                />

                <div className="event-form-actions">
                  <button
                    type="submit"
                    className="signup-btn"
                    disabled={eventLoading}
                  >
                    {eventLoading
                      ? "Saving..."
                      : editingId
                      ? "Update Event"
                      : "Create Event"}
                  </button>

                  <button
                    type="button"
                    className="login-btn"
                    onClick={() => setShowEventForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="search-bar">
            <span className="search-icon">⌕</span>

            <input
              type="text"
              placeholder="Search events by name, description or venue..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="category-list">
            {categories.map((category) => (
              <button
                key={category}
                className={
                  activeCategory === category
                    ? "category-btn active"
                    : "category-btn"
                }
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="message-box">Loading events...</div>
          ) : error ? (
            <div className="message-box error-message">{error}</div>
          ) : filteredEvents.length === 0 ? (
            <div className="message-box">
              <span className="empty-icon">📅</span>
              <h3>No events found</h3>
              <p>
                {events.length === 0
                  ? "There are no events yet. Organizers can create the first event!"
                  : "Try another search or category."}
              </p>
            </div>
          ) : (
            <div className="events-grid">
              {filteredEvents.map((event) => {
                const registered = isRegistered(event);

                return (
                  <article className="event-card" key={event._id}>
                    <div className="event-card-top">
                      <span className="event-category">
                        {event.category}
                      </span>
                      <span className="event-symbol">✦</span>
                    </div>

                    <div className="event-card-body">
                      <h3>{event.title}</h3>

                      <p className="event-description">
                        {event.description}
                      </p>

                      <div className="event-info">
                        <span>📅 {formatDate(event.date)}</span>
                        <span>🕒 {event.time}</span>
                        <span>📍 {event.venue}</span>
                      </div>

                      <div className="event-card-footer">
                        <span>
                          👥 {event.registrations?.length || 0} Registered
                        </span>
                      </div>

                      {isOrganizer ? (
                        <div className="event-management-actions">
                          <button
                            className="view-event-btn"
                            onClick={() => handleViewRegistrations(event._id)}
                          >
                            View Students
                          </button>
                          <button
                            className="view-event-btn"
                            onClick={() => openEditForm(event)}
                          >
                            Edit Event
                          </button>

                          <button
                            className="delete-event-btn"
                            onClick={() => handleDeleteEvent(event._id)}
                          >
                            Delete
                          </button>
                        </div>
                      ) : (
                        <button
                          className="view-event-btn registration-btn"
                          onClick={() =>
                            handleRegistration(event._id, registered)
                          }
                        >
                          {registered
                            ? "Cancel Registration"
                            : "Register Now →"}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="about-section" id="about">
          <div className="about-icon">💡</div>

          <div>
            <span className="section-label">ABOUT EVENTHIVE</span>
            <h2>Everything Campus, All in One Place.</h2>
            <p>
              EventHive is a campus event organization and registration
              platform that helps students discover events and organizers
              manage their activities with ease.
            </p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <a href="#home" className="brand footer-brand">
          <span className="brand-icon">E</span>
          <span>
            Event<span className="brand-highlight">Hive</span>
          </span>
        </a>

        <p>Bringing campus communities together.</p>

        <span>
          © {new Date().getFullYear()} EventHive. All rights reserved.
        </span>
      </footer>

      {showAuth && (
        <div className="auth-overlay" onClick={closeAuth}>
          <div
            className="auth-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="auth-close"
              onClick={closeAuth}
              aria-label="Close"
            >
              ×
            </button>

            <div className="auth-logo">
              <span className="brand-icon">E</span>
            </div>

            <h2>
              {authMode === "login"
                ? "Welcome Back!"
                : "Create Your Account"}
            </h2>

            <p className="auth-subtitle">
              {authMode === "login"
                ? "Log in to continue to EventHive."
                : "Join your campus community today."}
            </p>

            <div className="auth-tabs">
              <button
                className={authMode === "login" ? "selected" : ""}
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                }}
              >
                Login
              </button>

              <button
                className={authMode === "register" ? "selected" : ""}
                onClick={() => {
                  setAuthMode("register");
                  setAuthError("");
                }}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleAuth} className="auth-form">
              {authMode === "register" && (
                <>
                  <label>Full Name</label>
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </>
              )}

              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength="6"
                required
              />

              {authError && (
                <p className="auth-error">{authError}</p>
              )}

              <button
                type="submit"
                className="auth-submit"
                disabled={authLoading}
              >
                {authLoading
                  ? "Please wait..."
                  : authMode === "login"
                  ? "Login to EventHive"
                  : "Create Account"}
              </button>
            </form>

            <p className="auth-switch">
              {authMode === "login"
                ? "Don't have an account? "
                : "Already have an account? "}

              <button
                onClick={() => {
                  setAuthMode(
                    authMode === "login" ? "register" : "login"
                  );
                  setAuthError("");
                }}
              >
                {authMode === "login" ? "Register" : "Login"}
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
