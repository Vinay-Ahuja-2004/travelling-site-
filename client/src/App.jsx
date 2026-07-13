import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Navigate,
  Route,
  Routes,
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function formatINR(n) {
  const x = Number(n || 0);
  try {
    return x.toLocaleString("en-IN", { style: "currency", currency: "INR" });
  } catch {
    return `INR ${x}`;
  }
}

const PREMIUM_IMAGES = {
  cities: {
    "delhi": "https://images.unsplash.com/photo-1587135941948-670b381f08ce?w=800&auto=format&fit=crop&q=80",
    "mumbai": "https://images.unsplash.com/photo-1566552881560-0be862a7c445?w=800&auto=format&fit=crop&q=80",
    "goa": "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&auto=format&fit=crop&q=80",
    "jaipur": "https://images.unsplash.com/photo-1477587458883-47135acdb7ae?w=800&auto=format&fit=crop&q=80",
    "bangalore": "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=800&auto=format&fit=crop&q=80",
    "chennai": "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=800&auto=format&fit=crop&q=80",
    "hyderabad": "https://images.unsplash.com/photo-1608958416715-db14bbfe2fdf?w=800&auto=format&fit=crop&q=80",
    "kolkata": "https://images.unsplash.com/photo-1558431382-27e303142255?w=800&auto=format&fit=crop&q=80",
    "pune": "https://images.unsplash.com/photo-1601931552504-20a28f8f2d59?w=800&auto=format&fit=crop&q=80",
    "varanasi": "https://images.unsplash.com/photo-1561361058-c24cecae35ca?w=800&auto=format&fit=crop&q=80",
    "agra": "https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800&auto=format&fit=crop&q=80",
    "udaipur": "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?w=800&auto=format&fit=crop&q=80",
    "rishikesh": "https://images.unsplash.com/photo-1598977123418-45f04b615823?w=800&auto=format&fit=crop&q=80",
    "kerala": "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800&auto=format&fit=crop&q=80",
    "london": "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=800&auto=format&fit=crop&q=80",
    "paris": "https://images.unsplash.com/photo-1502602898536-47ad22581b52?w=800&auto=format&fit=crop&q=80",
    "mysore": "https://images.unsplash.com/photo-1600121848594-d8644e57abab?w=800&auto=format&fit=crop&q=80"
  },
  types: {
    "flight": "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=800&auto=format&fit=crop&q=80",
    "train": "https://images.unsplash.com/photo-1532103054090-334e6e60ab29?w=800&auto=format&fit=crop&q=80",
    "bus": "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop&q=80",
    "hotel": "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=80",
    "destination": "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&auto=format&fit=crop&q=80"
  },
  default: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&auto=format&fit=crop&q=80"
};

function getPremiumImage(city, type) {
  const normCity = String(city || "").toLowerCase().trim();
  const normType = String(type || "").toLowerCase().trim();
  
  if (normType === "destination" && PREMIUM_IMAGES.cities[normCity]) {
    return PREMIUM_IMAGES.cities[normCity];
  }
  if (normType === "hotel") {
    return PREMIUM_IMAGES.types.hotel;
  }
  if (PREMIUM_IMAGES.types[normType]) {
    return PREMIUM_IMAGES.types[normType];
  }
  if (PREMIUM_IMAGES.cities[normCity]) {
    return PREMIUM_IMAGES.cities[normCity];
  }
  return PREMIUM_IMAGES.default;
}

function listingImage(listing) {
  const fromDb = listing?.images?.[0];
  if (fromDb) return fromDb;

  const meta = listing?.meta || {};
  const city =
    listing?.type === "hotel"
      ? meta.location
      : listing?.type === "destination"
        ? meta.destinationCity
        : meta.to || meta.from || "travel";

  return getPremiumImage(city, listing?.type);
}

function destinationImage(city) {
  return getPremiumImage(city, "destination");
}

function bookingImage(b) {
  const type = b.listingType;
  const title = b.priceSnapshot?.title || "";
  let city = "travel";
  const cities = ["Delhi", "Mumbai", "Goa", "Bangalore", "Chennai", "Hyderabad", "Kolkata", "Pune", "Jaipur", "Varanasi", "Agra", "London", "Paris", "Kerala", "Udaipur", "Rishikesh", "Mysore"];
  for (const c of cities) {
    if (title.toLowerCase().includes(c.toLowerCase())) {
      city = c;
      break;
    }
  }
  return getPremiumImage(city, type);
}

function airlineBadgeText(listing) {
  if (listing?.type !== "flight") return "";
  const title = String(listing?.title || "");
  // Titles are like "Delhi -> Goa ... - Neon Saver"
  const parts = title.split("-").map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 2) return parts[parts.length - 1].split(" ").slice(0, 2).join(" ").toUpperCase();
  return "AIRLINE";
}

function getAirlineLogo(airlineName) {
  const logos = {
    "INDIGO": "/assets/logos/airlines/indigo.svg",
    "AIR INDIA": "/assets/logos/airlines/air-india.svg",
    "SPICEJET": "/assets/logos/airlines/spicejet.svg",
    "VISTARA": "/assets/logos/airlines/vistara.svg",
    "GO AIR": "/assets/logos/airlines/goair.svg",
    "EMIRATES": "/assets/logos/airlines/emirates.svg",
    "QATAR": "/assets/logos/airlines/qatar.svg",
    "SINGAPORE": "/assets/logos/airlines/singapore.svg",
    "NEON SAVER": "/assets/logos/airlines/indigo.svg", // Default to Indigo for demo
    "AIRLINE": "/assets/logos/airlines/indigo.svg" // Default logo
  };
  return logos[airlineName] || logos["AIRLINE"];
}

function ymd(d) {
  const dt = d instanceof Date ? d : new Date(d);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const day = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function todayPlus(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function NeonButton({ children, onClick, type = "button", disabled }) {
  return (
    <button
      type={type}
      className="btn neon"
      onClick={onClick}
      disabled={disabled}
    >
      <span className="btn-glow" />
      {children}
    </button>
  );
}

function GlassCard({ children, className = "", style }) {
  return <div className={`glass ${className}`} style={style}>{children}</div>;
}

function PillTabs({ value, onChange, items }) {
  return (
    <div className="tabs">
      {items.map((it) => (
        <button
          key={it.value}
          className={`tab ${value === it.value ? "active" : ""}`}
          onClick={() => onChange(it.value)}
          type="button"
        >
          <span className="tab-ink" />
          {it.label}
        </button>
      ))}
    </div>
  );
}

function FieldLabel({ children }) {
  return <div className="label">{children}</div>;
}

function TextInput({ value, onChange, type = "text", ...rest }) {
  return (
    <input
      className="input"
      value={value}
      type={type}
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  );
}

function NumberInput({ value, onChange, ...rest }) {
  return (
    <input
      className="input"
      value={value}
      type="number"
      onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
      {...rest}
    />
  );
}

function TextArea({ value, onChange, ...rest }) {
  return (
    <textarea
      className="textarea"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={4}
      {...rest}
    />
  );
}

function RequireAuth({ token, user, children }) {
  const loc = useLocation();
  if (!token) {
    return <Navigate to="/login" state={{ from: loc.pathname + loc.search }} replace />;
  }
  if (!user) {
    return <div className="page"><GlassCard>Loading profile...</GlassCard></div>;
  }
  return children;
}

function RequireAdmin({ token, user, children }) {
  return (
    <RequireAuth token={token} user={user}>
      {user?.role === "admin" ? children : <div className="page"><GlassCard>Admin only.</GlassCard></div>}
    </RequireAuth>
  );
}

function AuthCard({ title, subtitle, children }) {
  return (
    <div className="page">
      <div className="center-wrap">
        <GlassCard className="auth">
          <div className="auth-head">
            <img src="/assets/logos/trip-planner-logo.svg" alt="Trip Planner" className="logoMark" />
            <div>
              <div className="title">{title}</div>
              <div className="subtitle">{subtitle || "Make bookings. Feel the neon."}</div>
            </div>
          </div>
          {children}
        </GlassCard>
      </div>
    </div>
  );
}

function Home({ user, onSearch, initialFrom, initialTo, initialDate }) {
  const [type, setType] = useState("flight");

  const [from, setFrom] = useState(initialFrom || "Delhi");
  const [to, setTo] = useState(initialTo || "Goa");
  const [date, setDate] = useState(initialDate || "2026-05-20");

  const [location, setLocation] = useState("Goa");
  const [checkIn, setCheckIn] = useState(ymd(todayPlus(32)));
  const [nights, setNights] = useState(3);
  const [destinationCity, setDestinationCity] = useState("Goa");
  const [startDate, setStartDate] = useState(ymd(todayPlus(45)));
  const [days, setDays] = useState(3);

  useEffect(() => {
    if (type === "hotel") {
      setLocation(from);
      // Keep checkIn default to match seeded dates
    }
    if (type === "destination") {
      setDestinationCity(from);
      // Keep startDate default to match seeded dates
    }
    if (type === "train" || type === "bus") {
      setFrom("Delhi");
      setTo("Mumbai");
    } else if (type === "flight") {
      setFrom("Delhi");
      setTo("Jaipur");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  const tabs = useMemo(
    () => [
      { value: "flight", label: "Flights" },
      { value: "train", label: "Trains" },
      { value: "bus", label: "Buses" },
      { value: "hotel", label: "Hotels" },
      { value: "destination", label: "Destinations" },
    ],
    []
  );

  const destinations = useMemo(
    () => [
      { city: "London", label: "London", subtitle: "Royal sights & iconic riverside tours", image: "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?w=800&h=600&fit=crop" },
      { city: "Delhi", label: "Delhi", subtitle: "Historic markets, heritage forts, and modern cuisine", image: "https://images.unsplash.com/photo-1587135941948-670b381f08ce?w=800&h=600&fit=crop" },
      { city: "Mumbai", label: "Mumbai", subtitle: "City of dreams, coastlines and vibrant nightlife", image: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=800&h=600&fit=crop" },
      { city: "Paris", label: "Paris", subtitle: "Art, boulevards and timeless café culture", image: "https://images.unsplash.com/photo-1502602898536-47ad22581b52?w=800&h=600&fit=crop" },
      { city: "Goa", label: "Goa", subtitle: "Beautiful beaches, Portuguese architecture, and water sports", image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&h=600&fit=crop" },
      { city: "Jaipur", label: "Jaipur", subtitle: "Pink City, palaces, and royal heritage", image: "https://images.unsplash.com/photo-1599661046289-e3184284d14b?w=800&h=600&fit=crop" },
      { city: "Kerala", label: "Kerala", subtitle: "Backwaters, spice gardens, and Ayurvedic wellness", image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800&h=600&fit=crop" },
      { city: "Agra", label: "Agra", subtitle: "Taj Mahal, Mughal architecture, and historical monuments", image: "https://images.unsplash.com/photo-1587135941948-670b381f08ce?w=800&h=600&fit=crop" },
    ],
    []
  );

  const quickLinks = useMemo(
    () => [
      { label: "Book Trains", icon: "🚆", path: "/search?type=train&from=Delhi&to=Mumbai", description: "IRCTC trains across India" },
      { label: "Book Buses", icon: "🚌", path: "/search?type=bus&from=Delhi&to=Mumbai", description: "Bus tickets for all routes" },
      { label: "Find Hotels", icon: "🏨", path: "/search?type=hotel&from=Delhi", description: "Hotels, resorts & homestays" },
      { label: "Holiday Packages", icon: "✈️", path: "/search?type=destination&from=Goa", description: "Complete travel packages" },
    ],
    []
  );

  return (
    <div className="page">
      {/* Hero Section */}
      <div className="hero">
        <div className="heroContent">
          <div className="heroBadge">India's Leading Travel Booking Platform</div>
          <div className="heroTitle">
            Book Flights, Trains, Buses & Hotels
          </div>
          <div className="heroSubtitle">
            Compare prices from 1000+ travel sites in one click. Trusted by 10M+ travelers.
          </div>
        </div>

        <div className="heroSearch">
          <PillTabs value={type} onChange={setType} items={tabs} />

          {type === "flight" || type === "train" || type === "bus" ? (
            <div className="searchForm">
              <div className="searchRow">
                <div className="searchField">
                  <FieldLabel>From</FieldLabel>
                  <TextInput value={from} onChange={setFrom} placeholder="e.g. Delhi" />
                </div>
                <div className="searchField">
                  <FieldLabel>To</FieldLabel>
                  <TextInput value={to} onChange={setTo} placeholder="e.g. Goa" />
                </div>
                <div className="searchField">
                  <FieldLabel>Departure</FieldLabel>
                  <TextInput value={date} onChange={setDate} type="date" />
                </div>
                <div className="searchField">
                  <FieldLabel>Return (Optional)</FieldLabel>
                  <TextInput value="" onChange={() => {}} type="date" placeholder="Select return date" />
                </div>
              </div>
            </div>
          ) : null}

          {type === "hotel" ? (
            <div className="searchForm">
              <div className="searchRow">
                <div className="searchField">
                  <FieldLabel>City / Location</FieldLabel>
                  <TextInput value={location} onChange={setLocation} placeholder="e.g. Goa" />
                </div>
                <div className="searchField">
                  <FieldLabel>Guests</FieldLabel>
                  <select className="select">
                    <option>1 Room, 2 Adults</option>
                    <option>1 Room, 1 Adult</option>
                    <option>2 Rooms, 4 Adults</option>
                  </select>
                </div>
                <div className="searchField">
                  <FieldLabel>Check-in</FieldLabel>
                  <TextInput value={checkIn} onChange={setCheckIn} type="date" />
                </div>
                <div className="searchField">
                  <FieldLabel>Check-out</FieldLabel>
                  <TextInput value={ymd(new Date(checkIn).getTime() + nights * 24 * 60 * 60 * 1000)} onChange={() => {}} type="date" />
                </div>
              </div>
            </div>
          ) : null}

          {type === "destination" ? (
            <div className="searchForm">
              <div className="searchRow">
                <div className="searchField">
                  <FieldLabel>Destination City</FieldLabel>
                  <TextInput
                    value={destinationCity}
                    onChange={setDestinationCity}
                    placeholder="e.g. Goa"
                  />
                </div>
                <div className="searchField">
                  <FieldLabel>Travelers</FieldLabel>
                  <select className="select">
                    <option>2 Adults</option>
                    <option>1 Adult</option>
                    <option>Family (2A + 2C)</option>
                  </select>
                </div>
                <div className="searchField">
                  <FieldLabel>Start Date</FieldLabel>
                  <TextInput value={startDate} onChange={setStartDate} type="date" />
                </div>
                <div className="searchField">
                  <FieldLabel>Duration</FieldLabel>
                  <select className="select">
                    <option>3 Days / 2 Nights</option>
                    <option>5 Days / 4 Nights</option>
                    <option>7 Days / 6 Nights</option>
                  </select>
                </div>
              </div>
            </div>
          ) : null}

          <div className="searchActions">
            <NeonButton
              onClick={() => {
                if (type === "hotel") onSearch({ type, from: location, date: checkIn });
                else if (type === "destination") onSearch({ type, from: destinationCity, date: startDate });
                else onSearch({ type, from, to, date });
              }}
            >
              Search
            </NeonButton>
            <div className="searchHint">
              ⚡ Get instant confirmation • 💰 Best price guarantee • 🎫 Free cancellation
            </div>
          </div>
        </div>
      </div>

      {/* Quick Links Section */}
      <div className="quickLinksSection">
        <div className="sectionHeader">
          <div>
            <div className="sectionTitle">Popular Services</div>
            <div className="sectionSub">Everything you need for your perfect trip</div>
          </div>
        </div>
        <div className="quickLinksGrid">
          {quickLinks.map((link) => (
            <Link key={link.path} to={link.path} className="quickLinkCard">
              <div className="quickLinkIcon">{link.icon}</div>
              <div className="quickLinkContent">
                <div className="quickLinkTitle">{link.label}</div>
                <div className="quickLinkDesc">{link.description}</div>
              </div>
              <div className="quickLinkArrow">→</div>
            </Link>
          ))}
        </div>
      </div>

      {/* Welcome Section for Logged-in Users */}
      {user && (
        <div className="welcomeSection">
          <div className="welcomeCard">
            <div className="welcomeContent">
              <div className="welcomeAvatar">
                {user.name?.charAt(0)?.toUpperCase() || "U"}
              </div>
              <div className="welcomeText">
                <div className="welcomeTitle">Welcome back, {user.name}! 👋</div>
                <div className="welcomeSubtitle">{user.email}</div>
                <div className="welcomeDesc">Ready to plan your next adventure?</div>
              </div>
            </div>
            <Link to="/bookings" className="welcomeAction">
              View My Bookings →
            </Link>
          </div>
        </div>
      )}

      {/* Popular Destinations */}
      <div className="destinationsSection">
        <div className="sectionHeader">
          <div>
            <div className="sectionTitle">Popular Destinations</div>
            <div className="sectionSub">Explore the world's most beautiful places</div>
          </div>
          <Link to="/destinations" className="sectionLink">View All →</Link>
        </div>
        <div className="destinationsGrid">
          {destinations.map((destination) => (
            <div key={destination.city} className="destinationCard" onClick={() => onSearch({ type: "destination", from: destination.city, date: ymd(todayPlus(30)) })}>
              <div
                className="destinationImage"
                style={{ backgroundImage: `url(${destination.image})` }}
              >
                <div className="destinationOverlay">
                  <div className="destinationLabel">{destination.label}</div>
                </div>
              </div>
              <div className="destinationInfo">
                <div className="destinationDesc">{destination.subtitle}</div>
                <div className="destinationAction">Explore →</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Why Choose Us */}
      <div className="featuresSection">
        <div className="sectionHeader">
          <div>
            <div className="sectionTitle">Why Choose TripPlanner?</div>
            <div className="sectionSub">Millions of travelers trust us for their journeys</div>
          </div>
        </div>
        <div className="featuresGrid">
          <div className="featureCard">
            <div className="featureIcon">💰</div>
            <div className="featureTitle">Best Price Guarantee</div>
            <div className="featureDesc">Find the lowest prices or get 110% refund</div>
          </div>
          <div className="featureCard">
            <div className="featureIcon">⚡</div>
            <div className="featureTitle">Instant Booking</div>
            <div className="featureDesc">Book in seconds with instant confirmation</div>
          </div>
          <div className="featureCard">
            <div className="featureIcon">🎫</div>
            <div className="featureTitle">Free Cancellation</div>
            <div className="featureDesc">Cancel up to 24 hours before departure</div>
          </div>
          <div className="featureCard">
            <div className="featureIcon">🛡️</div>
            <div className="featureTitle">Secure Payments</div>
            <div className="featureDesc">Bank-grade security for all transactions</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrainsPage({ onSearch }) {
  const [from, setFrom] = useState("Delhi");
  const [to, setTo] = useState("Mumbai");
  const [date, setDate] = useState(ymd(todayPlus(7)));
  const [classType, setClassType] = useState("AC 3 Tier");

  const trainClasses = [
    "AC First Class",
    "AC 2 Tier",
    "AC 3 Tier",
    "Sleeper",
    "Second Sitting"
  ];

  const popularRoutes = [
    { from: "Delhi", to: "Mumbai", duration: "16h 30m", trains: 25 },
    { from: "Delhi", to: "Chennai", duration: "28h 15m", trains: 18 },
    { from: "Mumbai", to: "Kolkata", duration: "32h 45m", trains: 22 },
    { from: "Delhi", to: "Goa", duration: "24h 20m", trains: 12 },
  ];

  return (
    <div className="page">
      <div className="pageHeader">
        <div className="pageTitle">Book Train Tickets</div>
        <div className="pageSub">IRCTC authorized booking • Instant confirmation • All classes available</div>
      </div>

      <div className="bookingSection">
        <GlassCard className="bookingCard">
          <div className="bookingTitle">Search Trains</div>
          <div className="searchForm">
            <div className="searchRow">
              <div className="searchField">
                <FieldLabel>From Station</FieldLabel>
                <TextInput value={from} onChange={setFrom} placeholder="e.g. Delhi (DLI)" />
              </div>
              <div className="searchField">
                <FieldLabel>To Station</FieldLabel>
                <TextInput value={to} onChange={setTo} placeholder="e.g. Mumbai (BCT)" />
              </div>
              <div className="searchField">
                <FieldLabel>Journey Date</FieldLabel>
                <TextInput value={date} onChange={setDate} type="date" />
              </div>
              <div className="searchField">
                <FieldLabel>Class</FieldLabel>
                <select className="select" value={classType} onChange={(e) => setClassType(e.target.value)}>
                  {trainClasses.map(cls => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="searchActions">
              <NeonButton onClick={() => onSearch({ type: "train", from, to, date })}>
                Search Trains
              </NeonButton>
            </div>
          </div>
        </GlassCard>
      </div>

      <div className="popularRoutesSection">
        <div className="sectionHeader">
          <div>
            <div className="sectionTitle">Popular Train Routes</div>
            <div className="sectionSub">Most booked train journeys in India</div>
          </div>
        </div>
        <div className="routesGrid">
          {popularRoutes.map((route, index) => (
            <div key={index} className="routeCard" onClick={() => {
              setFrom(route.from);
              setTo(route.to);
              onSearch({ type: "train", from: route.from, to: route.to, date });
            }}>
              <div className="routeHeader">
                <div className="routeStations">{route.from} → {route.to}</div>
                <div className="routeDuration">{route.duration}</div>
              </div>
              <div className="routeInfo">
                <span className="routeTrains">{route.trains} trains available</span>
                <span className="routeAction">Book Now →</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function BusesPage({ onSearch }) {
  const [from, setFrom] = useState("Delhi");
  const [to, setTo] = useState("Jaipur");
  const [date, setDate] = useState(ymd(todayPlus(3)));
  const [busType, setBusType] = useState("AC Sleeper");

  const busTypes = [
    "AC Sleeper",
    "AC Seater",
    "Non-AC Sleeper",
    "Non-AC Seater",
    "Volvo AC",
    "Luxury"
  ];

  const popularBusRoutes = [
    { from: "Delhi", to: "Jaipur", operators: 45, minPrice: "₹450" },
    { from: "Mumbai", to: "Goa", operators: 32, minPrice: "₹800" },
    { from: "Delhi", to: "Agra", operators: 28, minPrice: "₹250" },
    { from: "Bangalore", to: "Chennai", operators: 52, minPrice: "₹350" },
  ];

  return (
    <div className="page">
      <div className="pageHeader">
        <div className="pageTitle">Book Bus Tickets</div>
        <div className="pageSub">RedBus partnership • 5000+ operators • Safe & comfortable travel</div>
      </div>

      <div className="bookingSection">
        <GlassCard className="bookingCard">
          <div className="bookingTitle">Search Buses</div>
          <div className="searchForm">
            <div className="searchRow">
              <div className="searchField">
                <FieldLabel>From City</FieldLabel>
                <TextInput value={from} onChange={setFrom} placeholder="e.g. Delhi" />
              </div>
              <div className="searchField">
                <FieldLabel>To City</FieldLabel>
                <TextInput value={to} onChange={setTo} placeholder="e.g. Jaipur" />
              </div>
              <div className="searchField">
                <FieldLabel>Journey Date</FieldLabel>
                <TextInput value={date} onChange={setDate} type="date" />
              </div>
              <div className="searchField">
                <FieldLabel>Bus Type</FieldLabel>
                <select className="select" value={busType} onChange={(e) => setBusType(e.target.value)}>
                  {busTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="searchActions">
              <NeonButton onClick={() => onSearch({ type: "bus", from, to, date })}>
                Search Buses
              </NeonButton>
            </div>
          </div>
        </GlassCard>
      </div>

      <div className="popularRoutesSection">
        <div className="sectionHeader">
          <div>
            <div className="sectionTitle">Popular Bus Routes</div>
            <div className="sectionSub">Most traveled bus routes with best operators</div>
          </div>
        </div>
        <div className="routesGrid">
          {popularBusRoutes.map((route, index) => (
            <div key={index} className="routeCard" onClick={() => {
              setFrom(route.from);
              setTo(route.to);
              onSearch({ type: "bus", from: route.from, to: route.to, date });
            }}>
              <div className="routeHeader">
                <div className="routeStations">{route.from} → {route.to}</div>
                <div className="routePrice">From {route.minPrice}</div>
              </div>
              <div className="routeInfo">
                <span className="routeTrains">{route.operators} operators</span>
                <span className="routeAction">Book Now →</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function HotelsPage({ onSearch }) {
  const [location, setLocation] = useState("Goa");
  const [checkIn, setCheckIn] = useState(ymd(todayPlus(7)));
  const [checkOut, setCheckOut] = useState(ymd(todayPlus(10)));
  const [guests, setGuests] = useState("2 Adults");
  const [roomType, setRoomType] = useState("Deluxe Room");

  const roomTypes = [
    "Standard Room",
    "Deluxe Room",
    "Suite",
    "Villa",
    "Resort Room"
  ];

  const popularHotels = [
    { name: "The Leela Goa", location: "Goa", rating: 4.8, price: "₹12,000", image: "https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=400&h=300&fit=crop" },
    { name: "Taj Mahal Palace", location: "Mumbai", rating: 4.9, price: "₹25,000", image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400&h=300&fit=crop" },
    { name: "ITC Grand Chola", location: "Chennai", rating: 4.7, price: "₹15,000", image: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop" },
    { name: "The Oberoi", location: "Delhi", rating: 4.8, price: "₹18,000", image: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=400&h=300&fit=crop" },
  ];

  return (
    <div className="page">
      <div className="pageHeader">
        <div className="pageTitle">Book Hotels & Resorts</div>
        <div className="pageSub">200,000+ hotels • Best price guarantee • Free cancellation</div>
      </div>

      <div className="bookingSection">
        <GlassCard className="bookingCard">
          <div className="bookingTitle">Find Your Perfect Stay</div>
          <div className="searchForm">
            <div className="searchRow">
              <div className="searchField">
                <FieldLabel>City / Location</FieldLabel>
                <TextInput value={location} onChange={setLocation} placeholder="e.g. Goa, Mumbai" />
              </div>
              <div className="searchField">
                <FieldLabel>Check-in</FieldLabel>
                <TextInput value={checkIn} onChange={setCheckIn} type="date" />
              </div>
              <div className="searchField">
                <FieldLabel>Check-out</FieldLabel>
                <TextInput value={checkOut} onChange={setCheckOut} type="date" />
              </div>
              <div className="searchField">
                <FieldLabel>Guests & Rooms</FieldLabel>
                <select className="select" value={guests} onChange={(e) => setGuests(e.target.value)}>
                  <option>1 Adult</option>
                  <option>2 Adults</option>
                  <option>2 Adults, 1 Child</option>
                  <option>Family (2A + 2C)</option>
                </select>
              </div>
            </div>
            <div className="searchActions">
              <NeonButton onClick={() => onSearch({ type: "hotel", from: location, date: checkIn })}>
                Search Hotels
              </NeonButton>
            </div>
          </div>
        </GlassCard>
      </div>

      <div className="popularHotelsSection">
        <div className="sectionHeader">
          <div>
            <div className="sectionTitle">Popular Hotels</div>
            <div className="sectionSub">Luxury stays and budget-friendly options</div>
          </div>
        </div>
        <div className="hotelsGrid">
          {popularHotels.map((hotel, index) => (
            <div key={index} className="hotelCard" onClick={() => {
              setLocation(hotel.location);
              onSearch({ type: "hotel", from: hotel.location, date: checkIn });
            }}>
              <div className="hotelImage" style={{ backgroundImage: `url(${hotel.image})` }} />
              <div className="hotelInfo">
                <div className="hotelName">{hotel.name}</div>
                <div className="hotelLocation">{hotel.location}</div>
                <div className="hotelRating">★ {hotel.rating}</div>
                <div className="hotelPrice">{hotel.price}/night</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DestinationsPage({ onSearch }) {
  const [destination, setDestination] = useState("Goa");
  const [startDate, setStartDate] = useState(ymd(todayPlus(14)));
  const [duration, setDuration] = useState("3 Days / 2 Nights");
  const [travelers, setTravelers] = useState("2 Adults");

  const destinations = [
    {
      name: "Goa",
      description: "Beautiful beaches, Portuguese architecture, and vibrant nightlife",
      image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=600&h=400&fit=crop",
      packages: 25,
      startingPrice: "₹8,500"
    },
    {
      name: "Kerala",
      description: "Backwaters, spice gardens, and Ayurvedic wellness retreats",
      image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=600&h=400&fit=crop",
      packages: 32,
      startingPrice: "₹12,000"
    },
    {
      name: "Jaipur",
      description: "Pink City, palaces, and royal heritage experiences",
      image: "https://images.unsplash.com/photo-1599661046289-e3184284d14b?w=600&h=400&fit=crop",
      packages: 28,
      startingPrice: "₹6,500"
    },
    {
      name: "Agra",
      description: "Taj Mahal, Mughal architecture, and historical monuments",
      image: "https://images.unsplash.com/photo-1587135941948-670b381f08ce?w=600&h=400&fit=crop",
      packages: 18,
      startingPrice: "₹5,200"
    },
    {
      name: "Udaipur",
      description: "City of Lakes, palaces, and Rajasthani culture",
      image: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=600&h=400&fit=crop",
      packages: 22,
      startingPrice: "₹7,800"
    },
    {
      name: "Rishikesh",
      description: "Adventure sports, yoga retreats, and Ganges river experiences",
      image: "https://images.unsplash.com/photo-1544008230-ac1e1fb4f4f4?w=600&h=400&fit=crop",
      packages: 15,
      startingPrice: "₹9,500"
    }
  ];

  return (
    <div className="page">
      <div className="pageHeader">
        <div className="pageTitle">Holiday Packages & Destinations</div>
        <div className="pageSub">Curated experiences • Complete packages • Best deals guaranteed</div>
      </div>

      <div className="bookingSection">
        <GlassCard className="bookingCard">
          <div className="bookingTitle">Plan Your Perfect Holiday</div>
          <div className="searchForm">
            <div className="searchRow">
              <div className="searchField">
                <FieldLabel>Destination</FieldLabel>
                <TextInput value={destination} onChange={setDestination} placeholder="e.g. Goa, Kerala" />
              </div>
              <div className="searchField">
                <FieldLabel>Start Date</FieldLabel>
                <TextInput value={startDate} onChange={setStartDate} type="date" />
              </div>
              <div className="searchField">
                <FieldLabel>Duration</FieldLabel>
                <select className="select" value={duration} onChange={(e) => setDuration(e.target.value)}>
                  <option>2 Days / 1 Night</option>
                  <option>3 Days / 2 Nights</option>
                  <option>5 Days / 4 Nights</option>
                  <option>7 Days / 6 Nights</option>
                </select>
              </div>
              <div className="searchField">
                <FieldLabel>Travelers</FieldLabel>
                <select className="select" value={travelers} onChange={(e) => setTravelers(e.target.value)}>
                  <option>1 Adult</option>
                  <option>2 Adults</option>
                  <option>2 Adults, 1 Child</option>
                  <option>Family (2A + 2C)</option>
                </select>
              </div>
            </div>
            <div className="searchActions">
              <NeonButton onClick={() => onSearch({ type: "destination", from: destination, date: startDate })}>
                Search Packages
              </NeonButton>
            </div>
          </div>
        </GlassCard>
      </div>

      <div className="destinationsExploreSection">
        <div className="sectionHeader">
          <div>
            <div className="sectionTitle">Explore Destinations</div>
            <div className="sectionSub">Discover amazing places and create unforgettable memories</div>
          </div>
        </div>
        <div className="exploreGrid">
          {destinations.map((dest, index) => (
            <div key={index} className="exploreCard" onClick={() => {
              setDestination(dest.name);
              onSearch({ type: "destination", from: dest.name, date: startDate });
            }}>
              <div className="exploreImage" style={{ backgroundImage: `url(${dest.image})` }}>
                <div className="exploreOverlay">
                  <div className="exploreName">{dest.name}</div>
                  <div className="explorePrice">From {dest.startingPrice}</div>
                </div>
              </div>
              <div className="exploreInfo">
                <div className="exploreDesc">{dest.description}</div>
                <div className="exploreStats">
                  <span>{dest.packages} packages available</span>
                  <span className="exploreAction">Explore →</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SearchResults({ token }) {
  const location = useLocation();
  const [params, setParams] = useSearchParams();

  const pathType = location.pathname === "/trains" ? "train" : location.pathname === "/buses" ? "bus" : location.pathname === "/hotels" ? "hotel" : location.pathname === "/packages" ? "destination" : null;

  const type = params.get("type") || pathType || "flight";
  const from = params.get("from") || (pathType === "train" || pathType === "bus" ? "Delhi" : pathType === "hotel" ? "Delhi" : pathType === "destination" ? "Goa" : "");
  const to = params.get("to") || (pathType === "train" || pathType === "bus" ? "Mumbai" : "");
  const date = params.get("date") || "";
  const q = params.get("q") || "";

  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setErr("");
      try {
        const res = await axios.get(`${API_URL}/api/search`, {
          params: { type, from, to, date, q },
        });
        setResults(res.data?.results || []);
      } catch (e) {
        setErr(e?.response?.data?.error || "Search failed");
      } finally {
        setLoading(false);
      }
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, from, to, date, q]);

  const navigate = useNavigate();

  const tabs = useMemo(
    () => [
      { value: "flight", label: "Flights" },
      { value: "train", label: "Trains" },
      { value: "bus", label: "Buses" },
      { value: "hotel", label: "Hotels" },
      { value: "destination", label: "Destinations" },
    ],
    []
  );

  const handleTypeChange = (newType) => {
    const newParams = new URLSearchParams(params);
    newParams.set("type", newType);
    setParams(newParams);
  };

  return (
    <div className="page">
      <div className="rowHead">
        <div>
          <div className="pageTitle">Results</div>
          <div className="pageSub">
            {type.toUpperCase()} · {from ? `From: ${from}` : ""}
            {to ? ` · To: ${to}` : ""}
            {date ? ` · ${date}` : ""}
          </div>
        </div>
        <Link to="/">Back</Link>
      </div>

      <PillTabs value={type} onChange={handleTypeChange} items={tabs} />

      <div className="stack">
        {err ? <GlassCard className="err">{err}</GlassCard> : null}
        {loading ? <GlassCard>Searching neon inventory...</GlassCard> : null}
        {!loading && !err && results.length === 0 ? (
          <GlassCard>No results. Try a different date or city.</GlassCard>
        ) : null}

        <div className="cards">
          {results.map((l) => {
            const img = listingImage(l);
            const badge = airlineBadgeText(l);
            const logoSrc = badge ? getAirlineLogo(badge) : null;
            return (
              <GlassCard key={l._id} className="card">
                <div className="cardMedia" style={{ backgroundImage: `url(${img})` }} />

                <div className="cardTop">
                  <div className="cardTitleRow">
                    <div className="cardTitle">{l.title}</div>
                    {logoSrc ? (
                      <div className="airlineBadge">
                        <img src={logoSrc} alt={badge} />
                      </div>
                    ) : null}
                  </div>
                  <div className="rating">
                    <span className="star">★</span> {Number(l.rating ?? 0).toFixed(1)}
                  </div>
                </div>
              <div className="cardMeta">
                <div className="metaLine">
                  <span className="metaTag">
                    {l.type === "flight" ? "✈️ Flight" : 
                     l.type === "train" ? "🚆 Train" : 
                     l.type === "bus" ? "🚌 Bus" : 
                     l.type === "hotel" ? "🏨 Hotel" : 
                     "🏝️ Package"}
                  </span>
                  <span className="metaSep">•</span>
                  <span className="metaText">
                    {formatINR(l.price?.amount)} / {l.type === "hotel" ? "room" : "seat"}
                  </span>
                </div>
                <div className="metaLine">
                  <span className="metaText">
                    Remaining: <b className="hot">{l.inventory?.remainingAvailable ?? 0}</b>
                  </span>
                </div>
              </div>
              <div className="cardActions">
                <NeonButton
                  onClick={() => navigate(`/listing/${l._id}`)}
                  disabled={(l.inventory?.remainingAvailable ?? 0) <= 0}
                >
                  Book
                </NeonButton>
                <Link to={`/listing/${l._id}`} className="ghostLink">
                  Details
                </Link>
              </div>
              </GlassCard>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ListingPage({ token }) {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [listing, setListing] = useState(null);
  const [err, setErr] = useState("");
  const navigate = useNavigate();

  const [quantity, setQuantity] = useState(1);
  const [passengerName, setPassengerName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [booking, setBooking] = useState(null);
  const [busy, setBusy] = useState(false);
  const [bookingErr, setBookingErr] = useState("");

  useEffect(() => {
    const run = async () => {
      setLoading(true);
      setErr("");
      try {
        const res = await axios.get(`${API_URL}/api/listings/${id}`);
        setListing(res.data?.listing || null);
      } catch (e) {
        setErr(e?.response?.data?.error || "Load failed");
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [id]);

  useEffect(() => {
    if (listing) {
      setQuantity(1);
    }
  }, [listing]);

  const maxQty = listing?.inventory?.remainingAvailable ?? 0;

  const metaText = () => {
    if (!listing) return "";
    const meta = listing.meta || {};
    if (listing.type === "flight" || listing.type === "train" || listing.type === "bus") {
      return `From ${meta.from} to ${meta.to} · Depart ${meta.departDate ? new Date(meta.departDate).toLocaleDateString() : ""}`;
    }
    if (listing.type === "hotel") {
      return `Location ${meta.location} · Check-in ${meta.checkInDate ? new Date(meta.checkInDate).toLocaleDateString() : ""} · Nights ${meta.nights ?? ""}`;
    }
    if (listing.type === "destination") {
      return `City ${meta.destinationCity} · Start ${meta.travelStartDate ? new Date(meta.travelStartDate).toLocaleDateString() : ""} · Days ${meta.days ?? ""}`;
    }
    return "";
  };

  const total = listing ? (Number(listing.price?.amount || 0) * Number(quantity || 0)) : 0;

  const paymentPayload = { listingId: id, quantity, passengerName, phone, notes, total };
  const proceedToPayment = () => {
    sessionStorage.setItem("pendingBooking", JSON.stringify(paymentPayload));
    navigate("/payment", { state: paymentPayload });
  };

  return (
    <div className="page">
      <div className="rowHead">
        <div>
          <div className="pageTitle">{listing?.title || "Loading..."}</div>
          <div className="pageSub">{listing ? metaText() : ""}</div>
        </div>
        <div className="rowHeadRight">
          <Link to="/">Home</Link>
          <Link to="/bookings" className="ghostLink">My bookings</Link>
        </div>
      </div>

      {loading ? (
        <GlassCard>Loading listing...</GlassCard>
      ) : err ? (
        <GlassCard className="err">{err}</GlassCard>
      ) : listing ? (
        <div className="split">
          <GlassCard className="splitLeft">
            <div className="detailImage" style={{ backgroundImage: `url(${listingImage(listing)})` }} />
            <div className="detailHero">
              <div className="detailPrice">
                {formatINR(listing.price?.amount)} <span className="detailUnit">/ {listing.type === "hotel" ? "room" : "seat"}</span>
              </div>
              <div className="detailRating">
                <span className="star">★</span> {Number(listing.rating ?? 0).toFixed(1)}
              </div>
              <div className="detailAvail">
                Remaining: <b className="hot">{listing.inventory?.remainingAvailable ?? 0}</b>
              </div>
            </div>
            <div className="detailDesc">{listing.description}</div>

            <div className="detailFacts">
              <div className="fact">
                <div className="factLabel">Type</div>
                <div className="factValue">{listing.type}</div>
              </div>
              <div className="fact">
                <div className="factLabel">Provider</div>
                <div className="factValue">{listing.provider || "TripPlanner"}</div>
              </div>
            </div>
          </GlassCard>

          <GlassCard className="splitRight">
            <div className="formTitle">Checkout (Mock Payment)</div>
            <div className="fieldRow">
              <div style={{ flex: 1 }}>
                <FieldLabel>Quantity</FieldLabel>
                <NumberInput
                  value={quantity}
                  onChange={setQuantity}
                  min={1}
                  max={Math.max(1, maxQty)}
                />
                <div className="hint">Remaining limited to {maxQty}.</div>
              </div>
            </div>
            <div className="fieldRow">
              <div style={{ flex: 1 }}>
                <FieldLabel>Your name</FieldLabel>
                <TextInput value={passengerName} onChange={setPassengerName} placeholder="e.g. Saksham" />
              </div>
              <div style={{ flex: 1 }}>
                <FieldLabel>Phone</FieldLabel>
                <TextInput value={phone} onChange={setPhone} placeholder="e.g. 9876543210" />
              </div>
            </div>
            <div className="fieldRow">
              <div style={{ flex: 1 }}>
                <FieldLabel>Notes (optional)</FieldLabel>
                <TextArea value={notes} onChange={setNotes} placeholder="Special requests, pickup notes, etc." />
              </div>
            </div>

            <div className="summary">
              <div className="sumLine">
                <span>Subtotal</span>
                <span className="hot">{formatINR(total)}</span>
              </div>
              <div className="sumLine dim">
                <span>Payment</span>
                <span>Mock (instant confirmation)</span>
              </div>
            </div>

            {booking ? (
              <div className="confirm">
                <div className="confirmTitle">Booking Confirmed</div>
                <div className="confirmRow">
                  Booking ID: <span className="mono">{booking._id}</span>
                </div>
                <div className="confirmRow">
                  Payment ID: <span className="mono">{booking.payment?.paymentId}</span>
                </div>
                <div className="confirmActions">
                  <NeonButton onClick={() => navigate("/bookings")}>Go to My Bookings</NeonButton>
                  <Link to="/" className="ghostLink">Search more</Link>
                </div>
              </div>
            ) : (
              <>
                {bookingErr ? <div className="errBlock">{bookingErr}</div> : null}
                <NeonButton onClick={proceedToPayment} disabled={busy || maxQty <= 0 || !passengerName || !phone}>
                  Proceed to Payment
                </NeonButton>
                <div className="hint">
                  This project uses a mock payment so it works instantly without Stripe.
                </div>
              </>
            )}
          </GlassCard>
        </div>
      ) : null}
    </div>
  );
}

function PaymentPage({ token }) {
  const navigate = useNavigate();
  const location = useLocation();
  const initialState = location.state || null;
  const [pendingBooking, setPendingBooking] = useState(initialState);

  const [card, setCard] = useState({ number: "", expiry: "", cvv: "", name: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    if (initialState) {
      sessionStorage.setItem("pendingBooking", JSON.stringify(initialState));
      setPendingBooking(initialState);
    } else {
      const stored = sessionStorage.getItem("pendingBooking");
      if (stored) {
        try {
          setPendingBooking(JSON.parse(stored));
        } catch {
          setPendingBooking(null);
        }
      }
    }
  }, [initialState]);

  const bookingDetails = pendingBooking || {};
  const { listingId, quantity = 1, passengerName, phone, notes, total } = bookingDetails;

  if (!listingId) {
    return (
      <div className="page">
        <GlassCard className="err">No booking details found. Please go back and try again.</GlassCard>
        <Link to="/">Back to Home</Link>
      </div>
    );
  }

  const processPayment = async () => {
    setErr("");
    setBooking(null);
    setBusy(true);
    try {
      if (!token) {
        navigate("/login", { state: { from: `/payment` }, replace: true });
        return;
      }

      // Mock validation
      const rawCardNum = card.number.replace(/\s/g, "");
      if (!rawCardNum || rawCardNum.length < 13) {
        setErr("Please enter a valid card number");
        return;
      }
      if (!card.expiry || !/^\d{2}\/\d{2}$/.test(card.expiry)) {
        setErr("Please enter expiry in MM/YY format");
        return;
      }
      if (!card.cvv || card.cvv.length < 3) {
        setErr("Please enter a valid CVV");
        return;
      }
      if (!card.name) {
        setErr("Please enter cardholder name");
        return;
      }

      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000)); // 2 second delay

      const res = await axios.post(
        `${API_URL}/api/bookings`,
        {
          listingId,
          quantity,
          passengerName,
          phone,
          notes,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setBooking(res.data?.booking || null);
      sessionStorage.removeItem("pendingBooking");
    } catch (e) {
      setErr(e?.response?.data?.error || "Payment failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div className="rowHead">
        <div>
          <div className="pageTitle">Secure Payment</div>
          <div className="pageSub">Virtual Payment Gateway - All transactions are simulated</div>
        </div>
        <Link to="/">Cancel</Link>
      </div>

      <div className="center-wrap">
        <GlassCard className="auth" style={{ maxWidth: "500px" }}>
          <div className="formTitle">Enter Payment Details</div>

          <div className="summary" style={{ marginBottom: "20px" }}>
            <div className="sumLine">
              <span>Total Amount</span>
              <span className="hot">{formatINR(total)}</span>
            </div>
            <div className="sumLine dim">
              <span>Passenger</span>
              <span>{passengerName}</span>
            </div>
            <div className="sumLine dim">
              <span>Quantity</span>
              <span>{quantity}</span>
            </div>
          </div>

          {booking ? (
            <div className="confirm">
              <div className="confirmTitle">Payment Successful!</div>
              <div className="confirmRow">
                Booking ID: <span className="mono">{booking._id}</span>
              </div>
              <div className="confirmRow">
                Payment ID: <span className="mono">{booking.payment?.paymentId}</span>
              </div>
              <div className="confirmActions">
                <NeonButton onClick={() => navigate("/bookings")}>View My Bookings</NeonButton>
                <Link to="/" className="ghostLink">Book Another</Link>
              </div>
            </div>
          ) : (
            <>
              {/* Visual Credit Card Mockup */}
              <div className="virtual-card">
                <div className="virtual-card-chip"></div>
                <div className="virtual-card-logo">VISA</div>
                <div className="virtual-card-number">
                  {card.number || "•••• •••• •••• ••••"}
                </div>
                <div className="virtual-card-details">
                  <div className="virtual-card-info">
                    <div className="virtual-card-label">CARDHOLDER</div>
                    <div className="virtual-card-value">{card.name.toUpperCase() || "YOUR NAME"}</div>
                  </div>
                  <div className="virtual-card-info virtual-card-expiry-section">
                    <div className="virtual-card-label">EXPIRES</div>
                    <div className="virtual-card-value">{card.expiry || "MM/YY"}</div>
                  </div>
                  <div className="virtual-card-info virtual-card-cvv-section">
                    <div className="virtual-card-label">CVV</div>
                    <div className="virtual-card-value">{card.cvv || "•••"}</div>
                  </div>
                </div>
              </div>

              <div className="fieldRow">
                <div style={{ flex: 1 }}>
                  <FieldLabel>Card Number</FieldLabel>
                  <TextInput
                    value={card.number}
                    onChange={(v) => {
                      const clean = v.replace(/\D/g, "").slice(0, 16);
                      const formatted = clean.replace(/(\d{4})(?=\d)/g, "$1 ");
                      setCard((s) => ({ ...s, number: formatted }));
                    }}
                    placeholder="1234 5678 9012 3456"
                    maxLength={19}
                  />
                </div>
              </div>
              <div className="fieldRow">
                <div style={{ flex: 1 }}>
                  <FieldLabel>Expiry Date</FieldLabel>
                  <TextInput
                    value={card.expiry}
                    onChange={(v) => setCard((s) => ({ ...s, expiry: v.replace(/\D/g, "").replace(/(\d{2})(\d{0,2})/, "$1/$2").slice(0, 5) }))}
                    placeholder="MM/YY"
                    maxLength={5}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <FieldLabel>CVV</FieldLabel>
                  <TextInput
                    value={card.cvv}
                    onChange={(v) => setCard((s) => ({ ...s, cvv: v.replace(/\D/g, "").slice(0, 4) }))}
                    placeholder="123"
                    maxLength={4}
                  />
                </div>
              </div>
              <div className="fieldRow">
                <div style={{ flex: 1 }}>
                  <FieldLabel>Cardholder Name</FieldLabel>
                  <TextInput
                    value={card.name}
                    onChange={(v) => setCard((s) => ({ ...s, name: v }))}
                    placeholder="John Doe"
                  />
                </div>
              </div>

              {err ? <div className="errBlock">{err}</div> : null}

              <NeonButton onClick={processPayment} disabled={busy}>
                {busy ? "Processing Payment..." : `Pay ${formatINR(total)}`}
              </NeonButton>

              <div className="hint" style={{ textAlign: "center", marginTop: "10px" }}>
                🔒 This is a virtual payment gateway for demo purposes only.<br />
                No real payment processing occurs.
              </div>
            </>
          )}
        </GlassCard>
      </div>
    </div>
  );
}

function LoginPage({ onAuth, token, user }) {
  const [loginMethod, setLoginMethod] = useState("password");
  const [form, setForm] = useState({ email: "user@example.com", password: "user123" });
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [mockOtp, setMockOtp] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    if (token && user) navigate("/", { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user]);

  const from = loc.state?.from || "/";

  const formatError = (error) => {
    if (typeof error === "string") return error;
    if (error?.fieldErrors) {
      const msgs = [];
      Object.entries(error.fieldErrors).forEach(([field, errors]) => {
        if (Array.isArray(errors) && errors.length > 0) {
          msgs.push(`${field}: ${errors[0]}`);
        }
      });
      return msgs.length > 0 ? msgs.join(" | ") : "Validation error";
    }
    return "Login failed";
  };

  const sendLoginOtp = async (event) => {
    if (event) event.preventDefault();
    const email = form.email.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      setErr("Please enter a valid email address");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const res = await axios.post(`${API_URL}/api/auth/login-otp-send`, { email });
      setMockOtp(res.data?.mockOtp || "");
      setOtpSent(true);
      setOtpCode("");
    } catch (e) {
      setErr(formatError(e?.response?.data?.error));
    } finally {
      setBusy(false);
    }
  };

  const verifyLoginOtp = async (event) => {
    if (event) event.preventDefault();
    const email = form.email.trim().toLowerCase();
    if (!otpCode || otpCode.length !== 6) {
      setErr("Please enter a valid 6-digit login code");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const res = await axios.post(`${API_URL}/api/auth/login-otp-verify`, { email, otp: otpCode.trim() });
      onAuth(res.data.token, res.data.user, "Login successful! Welcome back!");
      navigate(from, { replace: true });
    } catch (e) {
      setErr(formatError(e?.response?.data?.error));
    } finally {
      setBusy(false);
    }
  };

  const submitPasswordLogin = async (event) => {
    if (event) event.preventDefault();
    const email = form.email.trim().toLowerCase();
    const password = form.password.trim();
    if (!email || !password) {
      setErr("Email and password are required");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const res = await axios.post(`${API_URL}/api/auth/login`, { email, password });
      onAuth(res.data.token, res.data.user, "Login successful! Welcome back!");
      navigate(from, { replace: true });
    } catch (e) {
      setErr(formatError(e?.response?.data?.error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard title="Login" subtitle="Welcome back! Please sign in.">
      {/* Toggle login methods */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px", width: "100%" }}>
        <button
          type="button"
          className={`tab ${loginMethod === "password" ? "active" : ""}`}
          style={{ flex: 1, padding: "8px 12px", fontSize: "0.85rem" }}
          onClick={() => {
            setLoginMethod("password");
            setErr("");
            setOtpSent(false);
          }}
        >
          Password Login
          <span className="tab-ink"></span>
        </button>
        <button
          type="button"
          className={`tab ${loginMethod === "otp" ? "active" : ""}`}
          style={{ flex: 1, padding: "8px 12px", fontSize: "0.85rem" }}
          onClick={() => {
            setLoginMethod("otp");
            setErr("");
            setOtpSent(false);
          }}
        >
          OTP Login
          <span className="tab-ink"></span>
        </button>
      </div>

      {loginMethod === "password" ? (
        <form className="formGrid" onSubmit={submitPasswordLogin} noValidate>
          <div style={{ gridColumn: "1 / -1" }}>
            <FieldLabel>Email</FieldLabel>
            <TextInput value={form.email} onChange={(v) => setForm((s) => ({ ...s, email: v }))} placeholder="you@example.com" />
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
              <FieldLabel style={{ marginBottom: 0 }}>Password</FieldLabel>
              <Link to="/reset-password" style={{ fontSize: "0.85rem", color: "var(--primary-light)", textDecoration: "none" }}>
                Forgot Password?
              </Link>
            </div>
            <TextInput
              type="password"
              value={form.password}
              onChange={(v) => setForm((s) => ({ ...s, password: v }))}
              placeholder="••••••"
            />
          </div>
          {err ? <div style={{ gridColumn: "1 / -1" }} className="errBlock">{err}</div> : null}
          <div style={{ gridColumn: "1 / -1" }} className="stackSm">
            <NeonButton type="submit" disabled={busy}>
              {busy ? "Signing in..." : "Sign in"}
            </NeonButton>
            <div className="hint">
              New here?{" "}
              <Link to="/register" className="linkStrong" state={{ from }}>
                Create account
              </Link>
            </div>
            <div className="hint">
              Demo accounts:{" "}
              <span className="mono">admin@example.com / admin123</span> ·{" "}
              <span className="mono">user@example.com / user123</span>
            </div>
          </div>
        </form>
      ) : (
        <form className="formGrid" onSubmit={otpSent ? verifyLoginOtp : sendLoginOtp} noValidate>
          <div style={{ gridColumn: "1 / -1" }}>
            <FieldLabel>Email Address</FieldLabel>
            <TextInput
              value={form.email}
              onChange={(v) => setForm((s) => ({ ...s, email: v }))}
              placeholder="you@example.com"
              disabled={otpSent}
            />
          </div>

          {otpSent && (
            <>

              <div style={{ gridColumn: "1 / -1" }}>
                <FieldLabel>6-Digit Verification Code</FieldLabel>
                <TextInput
                  value={otpCode}
                  onChange={(v) => setOtpCode(v.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  maxLength={6}
                  style={{ textAlign: "center", letterSpacing: "4px", fontSize: "1.1rem" }}
                />
              </div>
            </>
          )}

          {err ? <div style={{ gridColumn: "1 / -1" }} className="errBlock">{err}</div> : null}

          <div style={{ gridColumn: "1 / -1" }} className="stackSm">
            <NeonButton type="submit" disabled={busy || (otpSent && otpCode.length !== 6)}>
              {busy ? "Processing..." : otpSent ? "Verify & Sign In" : "Send Login OTP"}
            </NeonButton>
            {otpSent && (
              <button
                type="button"
                className="ghostBtn"
                onClick={() => {
                  setOtpSent(false);
                  setMockOtp("");
                  setOtpCode("");
                  setErr("");
                }}
                style={{ width: "100%" }}
              >
                Change Email / Resend OTP
              </button>
            )}
            <div className="hint">
              New here?{" "}
              <Link to="/register" className="linkStrong" state={{ from }}>
                Create account
              </Link>
            </div>
          </div>
        </form>
      )}
    </AuthCard>
  );
}

function RegisterPage({ onAuth }) {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpErr, setOtpErr] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [mockOtp, setMockOtp] = useState("");

  const navigate = useNavigate();
  const loc = useLocation();
  const from = loc.state?.from || "/";

  const formatError = (error) => {
    if (typeof error === "string") return error;
    if (error?.fieldErrors) {
      const msgs = [];
      Object.entries(error.fieldErrors).forEach(([field, errors]) => {
        if (Array.isArray(errors) && errors.length > 0) {
          msgs.push(`${field}: ${errors[0]}`);
        }
      });
      return msgs.length > 0 ? msgs.join(" | ") : "Validation error";
    }
    return "Registration failed";
  };

  const isFormValid = () => {
    return form.name.trim().length >= 2 &&
           form.email.includes("@") &&
           form.password.length >= 6;
  };

  const requestOtp = async (event) => {
    if (event) event.preventDefault();
   
    // Client-side validation
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const password = form.password.trim();

    if (!name) {
      setErr("Name is required (minimum 2 characters)");
      return;
    }
    if (name.length < 2) {
      setErr("Name must be at least 2 characters");
      return;
    }
    if (!email) {
      setErr("Email is required");
      return;
    }
    if (!email.includes("@")) {
      setErr("Please enter a valid email address");
      return;
    }
    if (!password) {
      setErr("Password is required");
      return;
    }
    if (password.length < 6) {
      setErr("Password must be at least 6 characters");
      return;
    }

    setBusy(true);
    setErr("");
    try {
      const res = await axios.post(`${API_URL}/api/auth/register-otp-send`, { email });
      setMockOtp(res.data?.mockOtp || "");
      setShowOtpModal(true);
      setOtpCode("");
      setOtpErr("");
    } catch (e) {
      const errMsg = e?.response?.data?.error;
      if (errMsg === "Email already registered. Please login to continue.") {
        setErr("This email is already registered. Please login instead.");
      } else {
        setErr(formatError(errMsg));
      }
    } finally {
      setBusy(false);
    }
  };

  const verifyAndRegister = async (event) => {
    if (event) event.preventDefault();
    if (!otpCode || otpCode.trim().length !== 6) {
      setOtpErr("Please enter a valid 6-digit verification code");
      return;
    }
    setOtpLoading(true);
    setOtpErr("");
    try {
      const name = form.name.trim();
      const email = form.email.trim().toLowerCase();
      const password = form.password.trim();
      
      const res = await axios.post(`${API_URL}/api/auth/register`, {
        name,
        email,
        password,
        otp: otpCode.trim()
      });
      onAuth(res.data.token, res.data.user, "Account created successfully! Welcome!");
      navigate(from, { replace: true });
    } catch (e) {
      setOtpErr(formatError(e?.response?.data?.error));
    } finally {
      setOtpLoading(false);
    }
  };

  return (
    <>
      <AuthCard title="Register" subtitle="Join TripPlanner today.">
        <form className="formGrid" onSubmit={requestOtp} noValidate>
          <div style={{ gridColumn: "1 / -1" }}>
            <FieldLabel>Full Name</FieldLabel>
            <TextInput
              value={form.name}
              onChange={(v) => setForm((s) => ({ ...s, name: v }))}
              placeholder="John Doe"
            />
            <div className="hint" style={{ marginTop: "4px" }}>Minimum 2 characters</div>
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <FieldLabel>Email Address</FieldLabel>
            <TextInput
              type="email"
              value={form.email}
              onChange={(v) => setForm((s) => ({ ...s, email: v }))}
              placeholder="you@example.com"
            />
            <div className="hint" style={{ marginTop: "4px" }}>We'll never share your email</div>
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <FieldLabel>Password</FieldLabel>
            <TextInput
              type="password"
              value={form.password}
              onChange={(v) => setForm((s) => ({ ...s, password: v }))}
              placeholder="Min 6 characters"
            />
            <div className="hint" style={{ marginTop: "4px" }}>
              {form.password.length === 0 ? "Minimum 6 characters" :
               form.password.length < 6 ? `${6 - form.password.length} more characters needed` :
               "✓ Strong password"}
            </div>
          </div>
          {err ? <div style={{ gridColumn: "1 / -1" }} className="errBlock">{err}</div> : null}
          <div style={{ gridColumn: "1 / -1" }} className="stackSm">
            <NeonButton type="submit" disabled={busy || !isFormValid()}>
              {busy ? "Sending Code..." : "Create account"}
            </NeonButton>
            <div className="hint">
              Already have an account?{" "}
              <Link to="/login" className="linkStrong">
                Login
              </Link>
            </div>
          </div>
        </form>
      </AuthCard>

      {/* OTP Verification Modal Overlay */}
      {showOtpModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(15, 23, 42, 0.65)",
          backdropFilter: "blur(8px)",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}>
          <GlassCard className="auth" style={{ maxWidth: "420px", width: "100%", padding: "30px", border: "1px solid rgba(255, 255, 255, 0.15)" }}>
            <div className="formTitle" style={{ fontSize: "1.4rem", marginBottom: "8px" }}>Verify Your Email</div>
            <div className="hint" style={{ marginBottom: "20px", color: "var(--text-secondary)" }}>
              We've sent a 6-digit verification code to <b style={{ color: "var(--text)" }}>{form.email}</b>.
            </div>



            <form onSubmit={verifyAndRegister}>
              <div className="fieldRow" style={{ marginBottom: "20px" }}>
                <div style={{ flex: 1 }}>
                  <FieldLabel>6-Digit Verification Code</FieldLabel>
                  <TextInput
                    value={otpCode}
                    onChange={(v) => setOtpCode(v.replace(/\D/g, "").slice(0, 6))}
                    placeholder="123456"
                    maxLength={6}
                    style={{ textAlign: "center", letterSpacing: "4px", fontSize: "1.2rem" }}
                  />
                </div>
              </div>

              {otpErr ? <div className="errBlock" style={{ marginBottom: "20px" }}>{otpErr}</div> : null}

              <div className="stackSm">
                <NeonButton type="submit" disabled={otpLoading || otpCode.length !== 6}>
                  {otpLoading ? "Verifying..." : "Verify & Create Account"}
                </NeonButton>
                <button
                  type="button"
                  className="ghostBtn"
                  onClick={() => setShowOtpModal(false)}
                  style={{ width: "100%" }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </GlassCard>
        </div>
      )}
    </>
  );
}

function ResetPasswordPage() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [err, setErr] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [mockOtp, setMockOtp] = useState("");
  const navigate = useNavigate();

  const formatError = (error) => {
    if (typeof error === "string") return error;
    if (error?.fieldErrors) {
      const msgs = [];
      Object.entries(error.fieldErrors).forEach(([field, errors]) => {
        if (Array.isArray(errors) && errors.length > 0) {
          msgs.push(`${field}: ${errors[0]}`);
        }
      });
      return msgs.length > 0 ? msgs.join(" | ") : "Validation error";
    }
    return "Action failed";
  };

  const sendCode = async (event) => {
    if (event) event.preventDefault();
    const targetEmail = email.trim().toLowerCase();
    if (!targetEmail) {
      setErr("Email is required");
      return;
    }
    setBusy(true);
    setErr("");
    try {
      const res = await axios.post(`${API_URL}/api/auth/forgot-password-otp-send`, { email: targetEmail });
      setMockOtp(res.data?.mockOtp || "");
      setStep(2);
    } catch (e) {
      setErr(formatError(e?.response?.data?.error));
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async (event) => {
    if (event) event.preventDefault();
    const code = otp.trim();
    const pass = newPassword.trim();
    const confirm = confirmPassword.trim();

    if (!code || code.length !== 6) {
      setErr("Please enter a valid 6-digit reset code");
      return;
    }
    if (!pass || pass.length < 6) {
      setErr("Password must be at least 6 characters");
      return;
    }
    if (pass !== confirm) {
      setErr("Passwords do not match");
      return;
    }

    setBusy(true);
    setErr("");
    try {
      const res = await axios.post(`${API_URL}/api/auth/reset-password`, {
        email: email.trim().toLowerCase(),
        otp: code,
        newPassword: pass
      });
      setSuccessMsg(res.data?.message || "Password updated successfully!");
      setStep(3);
    } catch (e) {
      setErr(formatError(e?.response?.data?.error));
    } finally {
      setBusy(false);
    }
  };

  if (step === 3) {
    return (
      <AuthCard title="Reset Success" subtitle="Your password has been updated.">
        <div style={{ textAlign: "center" }} className="stackSm">
          <div className="confirm" style={{
            background: "rgba(34, 197, 94, 0.1)",
            borderColor: "rgba(34, 197, 94, 0.3)",
            color: "#16a34a",
            padding: "16px",
            borderRadius: "8px",
            marginBottom: "20px"
          }}>
            🎉 {successMsg}
          </div>
          <NeonButton onClick={() => navigate("/login")}>
            Back to Login
          </NeonButton>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Reset Password" subtitle="Verify email and enter a new password.">
      {step === 1 ? (
        <form className="formGrid" onSubmit={sendCode} noValidate>
          <div style={{ gridColumn: "1 / -1" }}>
            <FieldLabel>Email Address</FieldLabel>
            <TextInput
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
            />
            <div className="hint" style={{ marginTop: "4px" }}>
              Enter the email address associated with your account
            </div>
          </div>

          {err ? <div style={{ gridColumn: "1 / -1" }} className="errBlock">{err}</div> : null}

          <div style={{ gridColumn: "1 / -1" }} className="stackSm">
            <NeonButton type="submit" disabled={busy || !email}>
              {busy ? "Sending reset code..." : "Send Reset Code"}
            </NeonButton>
            <div className="hint">
              Remembered your password?{" "}
              <Link to="/login" className="linkStrong">
                Sign in
              </Link>
            </div>
          </div>
        </form>
      ) : (
        <form className="formGrid" onSubmit={resetPassword} noValidate>


          <div style={{ gridColumn: "1 / -1" }}>
            <FieldLabel>6-Digit Reset Code</FieldLabel>
            <TextInput
              value={otp}
              onChange={(v) => setOtp(v.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
              maxLength={6}
              style={{ textAlign: "center", letterSpacing: "4px", fontSize: "1.1rem" }}
            />
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <FieldLabel>New Password</FieldLabel>
            <TextInput
              type="password"
              value={newPassword}
              onChange={setNewPassword}
              placeholder="Min 6 characters"
              minLength={6}
              maxLength={72}
            />
            <div className="hint" style={{ marginTop: "4px" }}>Minimum 6 characters, maximum 72 characters</div>
          </div>

          <div style={{ gridColumn: "1 / -1" }}>
            <FieldLabel>Confirm New Password</FieldLabel>
            <TextInput
              type="password"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Confirm new password"
              minLength={6}
              maxLength={72}
            />
          </div>

          {err ? <div style={{ gridColumn: "1 / -1" }} className="errBlock">{err}</div> : null}

          <div style={{ gridColumn: "1 / -1" }} className="stackSm">
            <NeonButton type="submit" disabled={busy || otp.length !== 6 || newPassword.length < 6}>
              {busy ? "Updating password..." : "Reset Password"}
            </NeonButton>
            <button
              type="button"
              className="ghostBtn"
              onClick={() => setStep(1)}
              style={{ width: "100%" }}
            >
              Go Back
            </button>
          </div>
        </form>
      )}
    </AuthCard>
  );
}

function ProfilePage({ token, user, onAuth }) {
  const [name, setName] = useState(user?.name || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [success, setSuccess] = useState("");
  const [bookingCount, setBookingCount] = useState(0);
  const [activeTrips, setActiveTrips] = useState(0);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/bookings/my`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const list = res.data?.bookings || res.data || [];
        setBookingCount(list.length);
        const active = list.filter(b => b.status === "confirmed" || b.status === "Approved").length;
        setActiveTrips(active);
      } catch (err) {
        console.error("Failed to load profile stats:", err);
      }
    };
    fetchStats();
  }, [token]);

  useEffect(() => {
    if (user?.name) {
      setName(user.name);
    }
  }, [user]);

  const formatError = (error) => {
    if (typeof error === "string") return error;
    if (error?.fieldErrors) {
      const msgs = [];
      Object.entries(error.fieldErrors).forEach(([field, errors]) => {
        if (Array.isArray(errors) && errors.length > 0) {
          msgs.push(`${field}: ${errors[0]}`);
        }
      });
      return msgs.length > 0 ? msgs.join(" | ") : "Validation error";
    }
    return "Failed to update profile";
  };

  const handleUpdate = async (e) => {
    if (e) e.preventDefault();
    setBusy(true);
    setErr("");
    setSuccess("");

    if (!name.trim()) {
      setErr("Name cannot be empty");
      setBusy(false);
      return;
    }

    if (newPassword) {
      if (!currentPassword) {
        setErr("Current password is required to change password");
        setBusy(false);
        return;
      }
      if (newPassword.length < 6) {
        setErr("New password must be at least 6 characters");
        setBusy(false);
        return;
      }
      if (newPassword !== confirmPassword) {
        setErr("New passwords do not match");
        setBusy(false);
        return;
      }
    }

    try {
      const payload = { name: name.trim() };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }

      const res = await axios.put(`${API_URL}/api/auth/profile`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      onAuth(res.data.token, res.data.user, "Profile updated successfully!");
      setSuccess("Profile updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setErr(formatError(err?.response?.data?.error));
    } finally {
      setBusy(false);
    }
  };

  const formattedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric"
      })
    : "N/A";

  return (
    <div className="page" style={{ padding: "40px 20px" }}>
      <div className="center-wrap" style={{ maxWidth: "950px", margin: "0 auto" }}>
        
        <div className="profileLayout">
          
          {/* Left Column - Card Summary */}
          <div className="profileSummaryCard">
            <div className="profilePageAvatar">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="profilePageName">{user?.name || "User"}</div>
            <div className="profilePageEmail">{user?.email}</div>
            
            <div className="heroBadge" style={{ background: "rgba(59, 130, 246, 0.15)", color: "#93c5fd", border: "1px solid rgba(59, 130, 246, 0.3)", padding: "4px 12px", borderRadius: "6px", fontSize: "0.8rem", textTransform: "uppercase", fontWeight: "700", marginBottom: "20px" }}>
              {user?.role || "User"}
            </div>
            
            <div style={{ color: "var(--text-light)", fontSize: "0.85rem", marginBottom: "10px" }}>
              Member Since
            </div>
            <div style={{ color: "var(--text)", fontSize: "0.95rem", fontWeight: "600", marginBottom: "20px" }}>
              {formattedDate}
            </div>

            <div className="profileStatRow">
              <div className="profileStatCard bookings">
                <div className="profileStatVal">{bookingCount}</div>
                <div className="profileStatLbl">Total Bookings</div>
              </div>
              <div className="profileStatCard trips">
                <div className="profileStatVal">{activeTrips}</div>
                <div className="profileStatLbl">Confirmed Trips</div>
              </div>
            </div>
          </div>

          {/* Right Column - Forms */}
          <GlassCard style={{ padding: "30px" }}>
            <div style={{ fontSize: "1.3rem", fontWeight: "700", color: "var(--text)", marginBottom: "20px", borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: "12px" }}>
              Account Settings
            </div>

            <form onSubmit={handleUpdate} className="formGrid" noValidate>
              <div style={{ gridColumn: "1 / -1" }}>
                <FieldLabel>Display Name</FieldLabel>
                <TextInput
                  value={name}
                  onChange={setName}
                  placeholder="Your name"
                  minLength={2}
                  maxLength={50}
                />
                <div className="hint" style={{ marginTop: "4px" }}>Minimum 2 characters, maximum 50 characters</div>
              </div>

              <div className="formDivider">
                <div style={{ fontWeight: "600", fontSize: "1.05rem", color: "var(--text)", marginBottom: "15px" }}>Security & Password</div>
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <FieldLabel>Current Password</FieldLabel>
                <TextInput
                  type="password"
                  value={currentPassword}
                  onChange={setCurrentPassword}
                  placeholder="Required to change password"
                  minLength={6}
                  maxLength={72}
                />
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <FieldLabel>New Password</FieldLabel>
                <TextInput
                  type="password"
                  value={newPassword}
                  onChange={setNewPassword}
                  placeholder="Min 6 characters"
                  minLength={6}
                  maxLength={72}
                />
                <div className="hint" style={{ marginTop: "4px" }}>Minimum 6 characters, maximum 72 characters</div>
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <FieldLabel>Confirm New Password</FieldLabel>
                <TextInput
                  type="password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  placeholder="Confirm new password"
                  minLength={6}
                  maxLength={72}
                />
              </div>

              {err && <div style={{ gridColumn: "1 / -1" }} className="errBlock">{err}</div>}
              {success && <div className="confirm" style={{ gridColumn: "1 / -1", background: "rgba(34, 197, 94, 0.1)", borderColor: "rgba(34, 197, 94, 0.3)", color: "#16a34a", padding: "12px", borderRadius: "8px", fontSize: "0.9rem" }}>{success}</div>}

              <div style={{ gridColumn: "1 / -1", marginTop: "20px" }}>
                <NeonButton type="submit" disabled={busy}>
                  {busy ? "Saving Changes..." : "Save Changes"}
                </NeonButton>
              </div>
            </form>
          </GlassCard>

        </div>
      </div>
    </div>
  );
}

function MyBookings({ token }) {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [bookings, setBookings] = useState([]);

  const fetchBookings = async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await axios.get(`${API_URL}/api/bookings/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBookings(res.data?.bookings || []);
    } catch (e) {
      setErr(e?.response?.data?.error || "Failed to load bookings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="page">
      <div className="rowHead">
        <div>
          <div className="pageTitle">My Bookings</div>
          <div className="pageSub">Instant mock payment + inventory decrement</div>
        </div>
        <Link to="/">Home</Link>
      </div>

      <div className="stack">
        {err ? <GlassCard className="err">{err}</GlassCard> : null}
        {loading ? <GlassCard>Loading...</GlassCard> : null}
        {!loading && !err && bookings.length === 0 ? <GlassCard>No bookings yet.</GlassCard> : null}
        <div className="cards">
          {bookings.map((b) => (
            <GlassCard key={b._id} className="card">
              <div className="cardMedia" style={{ backgroundImage: `url(${bookingImage(b)})` }} />
              <div className="cardTop">
                <div className="cardTitle">{b.priceSnapshot?.title}</div>
                <div className="rating">
                  <span className={`metaTag status-${b.status}`}>
                    {b.status === "confirmed" ? "✅ Confirmed" : 
                     b.status === "cancelled" ? "❌ Cancelled" : 
                     "⏳ Pending"}
                  </span>
                </div>
              </div>
              <div className="cardMeta">
                <div className="metaLine">
                  <span className="metaText">
                    Qty: <b className="hot">{b.quantity}</b> ·{" "}
                    Total:{" "}
                    <b>{formatINR(b.payment?.paidAmount)}</b>
                  </span>
                </div>
                <div className="metaLine">
                  <span className="metaText">
                    Payment: <span className="mono">{b.payment?.paymentId}</span>
                  </span>
                </div>
              </div>
              <div className="cardActions">
                <Link to={`/listing/${b.listingId}`} className="ghostLink">
                  View listing
                </Link>
                <button className="ghostBtn" onClick={fetchBookings} type="button">
                  Refresh
                </button>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </div>
  );
}

function AdminPage({ token }) {
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [listings, setListings] = useState([]);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    type: "flight",
    title: "",
    description: "",
    from: "",
    to: "",
    date: ymd(todayPlus(35)),
    nightsOrDays: 3,
    inventoryTotal: 10,
    inventoryRemaining: undefined,
    priceAmount: 2000,
    rating: 4.3,
    imageUrl: "",
  });

  const refresh = async () => {
    setLoading(true);
    setErr("");
    try {
      const res = await axios.get(`${API_URL}/api/admin/listings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setListings(res.data?.listings || []);
    } catch (e) {
      setErr(e?.response?.data?.error || "Failed to load admin listings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const deleteListing = async (id) => {
    if (!confirm("Delete this listing?")) return;
    setBusy(true);
    try {
      await axios.delete(`${API_URL}/api/admin/listings/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (editingId === id) {
        cancelEdit();
      }
      await refresh();
    } catch (e) {
      setErr(e?.response?.data?.error || "Delete failed");
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (l) => {
    setEditingId(l._id);
    const meta = l.meta || {};
    
    // Determine nightsOrDays based on type
    let nightsOrDaysVal = 3;
    if (l.type === "flight" || l.type === "train" || l.type === "bus") {
      nightsOrDaysVal = meta.durationMins || 180;
    } else if (l.type === "hotel") {
      nightsOrDaysVal = meta.nights || 3;
    } else if (l.type === "destination") {
      nightsOrDaysVal = meta.days || 4;
    }

    // Determine from and to based on type
    let fromVal = "";
    let toVal = "";
    if (l.type === "flight" || l.type === "train" || l.type === "bus") {
      fromVal = meta.from || "";
      toVal = meta.to || "";
    } else if (l.type === "hotel") {
      fromVal = meta.location || "";
    } else if (l.type === "destination") {
      fromVal = meta.destinationCity || "";
    }

    // Determine date based on type
    let dateVal = ymd(todayPlus(35));
    if (l.type === "flight" || l.type === "train" || l.type === "bus") {
      dateVal = meta.departDate ? ymd(meta.departDate) : dateVal;
    } else if (l.type === "hotel") {
      dateVal = meta.checkInDate ? ymd(meta.checkInDate) : dateVal;
    } else if (l.type === "destination") {
      dateVal = meta.travelStartDate ? ymd(meta.travelStartDate) : dateVal;
    }

    setForm({
      type: l.type,
      title: l.title || "",
      description: l.description || "",
      from: fromVal,
      to: toVal,
      date: dateVal,
      nightsOrDays: nightsOrDaysVal,
      inventoryTotal: l.inventory?.totalAvailable ?? 10,
      inventoryRemaining: l.inventory?.remainingAvailable ?? 10,
      priceAmount: l.price?.amount ?? 2000,
      rating: l.rating ?? 4.3,
      imageUrl: l.images?.[0] || "",
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({
      type: "flight",
      title: "",
      description: "",
      from: "",
      to: "",
      date: ymd(todayPlus(35)),
      nightsOrDays: 3,
      inventoryTotal: 10,
      inventoryRemaining: undefined,
      priceAmount: 2000,
      rating: 4.3,
      imageUrl: "",
    });
  };

  const createListing = async () => {
    setBusy(true);
    setErr("");
    try {
      const common = {
        type: form.type,
        title: form.title || `New ${form.type}`,
        description: form.description || "",
        images: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
        meta: {},
        inventory: { totalAvailable: Number(form.inventoryTotal || 0) },
        price: { amount: Number(form.priceAmount || 0), currency: "INR" },
        rating: Number(form.rating || 4.3),
      };

      if (form.type === "flight" || form.type === "train" || form.type === "bus") {
        common.meta = {
          from: form.from,
          to: form.to,
          departDate: form.date,
          stops: form.type === "flight" ? 0 : undefined,
          durationMins: form.type === "train" || form.type === "bus" ? Number(form.nightsOrDays || 180) : undefined,
        };
      } else if (form.type === "hotel") {
        common.meta = {
          location: form.from,
          checkInDate: form.date,
          nights: Number(form.nightsOrDays || 3),
        };
      } else if (form.type === "destination") {
        common.meta = {
          destinationCity: form.from,
          travelStartDate: form.date,
          days: Number(form.nightsOrDays || 4),
          includes: [],
        };
      }

      const res = await axios.post(`${API_URL}/api/admin/listings`, common, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setForm((s) => ({ ...s, title: "", description: "", imageUrl: "" }));
      await refresh();
      return res;
    } catch (e) {
      setErr(e?.response?.data?.error || "Create failed");
    } finally {
      setBusy(false);
    }
  };

  const updateListing = async (id) => {
    setBusy(true);
    setErr("");
    try {
      const common = {
        type: form.type,
        title: form.title || `Updated ${form.type}`,
        description: form.description || "",
        images: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
        meta: {},
        inventory: { 
          totalAvailable: Number(form.inventoryTotal || 0),
          remainingAvailable: Number(form.inventoryRemaining !== undefined ? form.inventoryRemaining : form.inventoryTotal || 0)
        },
        price: { amount: Number(form.priceAmount || 0), currency: "INR" },
        rating: Number(form.rating || 4.3),
      };

      if (form.type === "flight" || form.type === "train" || form.type === "bus") {
        common.meta = {
          from: form.from,
          to: form.to,
          departDate: form.date,
          stops: form.type === "flight" ? 0 : undefined,
          durationMins: form.type === "train" || form.type === "bus" ? Number(form.nightsOrDays || 180) : undefined,
        };
      } else if (form.type === "hotel") {
        common.meta = {
          location: form.from,
          checkInDate: form.date,
          nights: Number(form.nightsOrDays || 3),
        };
      } else if (form.type === "destination") {
        common.meta = {
          destinationCity: form.from,
          travelStartDate: form.date,
          days: Number(form.nightsOrDays || 4),
          includes: [],
        };
      }

      await axios.put(`${API_URL}/api/admin/listings/${id}`, common, {
        headers: { Authorization: `Bearer ${token}` },
      });
      cancelEdit();
      await refresh();
    } catch (e) {
      setErr(e?.response?.data?.error || "Update failed");
    } finally {
      setBusy(false);
    }
  };

  const totalListings = listings.length;
  const flightsCount = listings.filter((l) => l.type === "flight").length;
  const hotelsCount = listings.filter((l) => l.type === "hotel").length;
  const othersCount = totalListings - flightsCount - hotelsCount;

  const previewImgUrl = useMemo(() => {
    if (form.imageUrl?.trim()) return form.imageUrl.trim();
    const city = form.type === "hotel" ? form.from : form.type === "destination" ? form.from : form.to || form.from || "travel";
    return getPremiumImage(city, form.type);
  }, [form.imageUrl, form.from, form.to, form.type]);

  return (
    <div className="page" style={{ paddingBottom: "60px" }}>
      <div className="rowHead" style={{ marginBottom: "30px" }}>
        <div>
          <div className="pageTitle">Admin Panel</div>
          <div className="pageSub">Manage listings (MongoDB)</div>
        </div>
        <Link to="/" className="adminBackHomeBtn">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="icon-svg">
            <line x1="19" y1="12" x2="5" y2="12"></line>
            <polyline points="12 19 5 12 12 5"></polyline>
          </svg>
          <span>Back to Portal</span>
        </Link>
      </div>

      {/* Admin Dashboard Stats Summary */}
      <div className="adminStatsGrid">
        <GlassCard className="adminStatCard">
          <div className="adminStatIcon" style={{ color: "var(--text)" }}>📋</div>
          <div className="adminStatInfo">
            <div className="adminStatVal">{loading ? "..." : totalListings}</div>
            <div className="adminStatLbl">Total Items</div>
          </div>
        </GlassCard>
        <GlassCard className="adminStatCard">
          <div className="adminStatIcon" style={{ color: "#3b82f6" }}>✈️</div>
          <div className="adminStatInfo">
            <div className="adminStatVal">{loading ? "..." : flightsCount}</div>
            <div className="adminStatLbl">Flights</div>
          </div>
        </GlassCard>
        <GlassCard className="adminStatCard">
          <div className="adminStatIcon" style={{ color: "#10b981" }}>🏨</div>
          <div className="adminStatInfo">
            <div className="adminStatVal">{loading ? "..." : hotelsCount}</div>
            <div className="adminStatLbl">Hotels</div>
          </div>
        </GlassCard>
        <GlassCard className="adminStatCard">
          <div className="adminStatIcon" style={{ color: "#8b5cf6" }}>🎒</div>
          <div className="adminStatInfo">
            <div className="adminStatVal">{loading ? "..." : othersCount}</div>
            <div className="adminStatLbl">Other Deals</div>
          </div>
        </GlassCard>
      </div>

      <div className="split">
        {/* Left Side: Create/Edit Listing form */}
        <GlassCard className="splitLeft" style={{ padding: "28px" }}>
          {/* Live Visual Card Preview */}
          <div className="formPreviewBanner" style={{ backgroundImage: `url(${previewImgUrl})` }}>
            <div className="formPreviewOverlay">
              <div className="formPreviewHeader">
                <span className={`adminTypeBadge type-${form.type}`} style={{ border: "1px solid rgba(255,255,255,0.2)", background: "rgba(0,0,0,0.45)" }}>
                  {form.type}
                </span>
                <span className="formPreviewPrice">
                  {formatINR(form.priceAmount)}
                </span>
              </div>
              <div className="formPreviewFooter">
                <div className="formPreviewTitle">
                  {form.title || "Untitled Deal Preview"}
                </div>
                <div className="formPreviewSubtitle">
                  {form.type === "hotel" ? `🏨 Stay in ${form.from || "(Enter Location)"}` :
                   form.type === "destination" ? `🎒 Trip to ${form.from || "(Enter Destination)"}` :
                   `✈️ ${form.from || "Origin"} → ${form.to || "Destination"}`}
                </div>
              </div>
            </div>
          </div>

          <div className="formTitle" style={{ fontSize: "1.25rem", borderBottom: "1px solid var(--border)", paddingBottom: "12px", marginBottom: "20px" }}>
            {editingId ? "✏️ Edit Deal Details" : "➕ Create New Listing"}
          </div>
          {err ? <div className="errBlock" style={{ marginBottom: "20px" }}>{err}</div> : null}

          <div className="formGrid adminGrid" style={{ gap: "16px 20px" }}>
            <div>
              <FieldLabel>Deal Type</FieldLabel>
              <select className="select" value={form.type} onChange={(e) => setForm((s) => ({ ...s, type: e.target.value }))} disabled={editingId !== null}>
                <option value="flight">✈️ flight</option>
                <option value="train">🚆 train</option>
                <option value="bus">🚌 bus</option>
                <option value="hotel">🏨 hotel</option>
                <option value="destination">🎒 destination</option>
              </select>
            </div>
            <div>
              <FieldLabel>Available Date</FieldLabel>
              <input className="input" type="date" value={form.date} onChange={(e) => setForm((s) => ({ ...s, date: e.target.value }))} />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <FieldLabel>Title</FieldLabel>
              <TextInput 
                value={form.title} 
                onChange={(v) => setForm((s) => ({ ...s, title: v }))} 
                placeholder={
                  form.type === "flight" ? "e.g. Delhi -> Mumbai (Non-stop) - Indigo" :
                  form.type === "hotel" ? "e.g. The Taj Mahal Palace" : "e.g. Goa Beach Bliss (3 days)"
                } 
              />
            </div>
            <div style={{ gridColumn: "1 / -1" }}>
              <FieldLabel>Description</FieldLabel>
              <TextArea value={form.description} onChange={(v) => setForm((s) => ({ ...s, description: v }))} placeholder="Provide descriptive details for users..." />
            </div>

            {/* Cover Image Input Field */}
            <div style={{ gridColumn: "1 / -1" }}>
              <FieldLabel>Cover Image URL (Optional)</FieldLabel>
              <TextInput 
                value={form.imageUrl} 
                onChange={(v) => setForm((s) => ({ ...s, imageUrl: v }))} 
                placeholder="https://images.unsplash.com/... or leave blank for auto fallback" 
              />
              <div className="hint" style={{ marginTop: "4px" }}>
                Provide a custom cover image URL or select from presets below. Leave blank for auto matching.
              </div>
            </div>

            {/* Cover Presets */}
            <div style={{ gridColumn: "1 / -1" }}>
              <FieldLabel>Quick Image Presets</FieldLabel>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "6px" }}>
                {[
                  { name: "Beach (Goa)", url: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&q=80" },
                  { name: "Taj Mahal (Agra)", url: "https://images.unsplash.com/photo-1564507592333-c60657eea523?w=800&q=80" },
                  { name: "Palace (Jaipur)", url: "https://images.unsplash.com/photo-1477587458883-47135acdb7ae?w=800&q=80" },
                  { name: "Gateway (Mumbai)", url: "https://images.unsplash.com/photo-1566552881560-0be862a7c445?w=800&q=80" },
                  { name: "Houseboat (Kerala)", url: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800&q=80" },
                ].map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    className="adminActionBtn"
                    style={{ padding: "6px 12px", borderRadius: "8px", fontSize: "0.75rem", border: form.imageUrl === preset.url ? "1px solid var(--primary)" : "1px solid var(--border)" }}
                    onClick={() => setForm((s) => ({ ...s, imageUrl: preset.url }))}
                  >
                    {preset.name}
                  </button>
                ))}
                {form.imageUrl && (
                  <button
                    type="button"
                    className="adminActionBtn"
                    style={{ padding: "6px 12px", borderRadius: "8px", fontSize: "0.75rem", color: "var(--secondary)", borderColor: "rgba(239,68,68,0.2)" }}
                    onClick={() => setForm((s) => ({ ...s, imageUrl: "" }))}
                  >
                    Clear Custom
                  </button>
                )}
              </div>
            </div>

            <div style={{ gridColumn: (form.type === "flight" || form.type === "train" || form.type === "bus") ? "span 1" : "span 2" }}>
              <FieldLabel>
                {form.type === "hotel" ? "Location City" : form.type === "destination" ? "Target Destination" : "Origin City"}
              </FieldLabel>
              <TextInput 
                value={form.from} 
                onChange={(v) => setForm((s) => ({ ...s, from: v }))} 
                placeholder={
                  form.type === "hotel" ? "e.g. Mumbai" :
                  form.type === "destination" ? "e.g. Goa" : "e.g. Delhi"
                } 
              />
            </div>
            {(form.type === "flight" || form.type === "train" || form.type === "bus") && (
              <div>
                <FieldLabel>Destination City</FieldLabel>
                <TextInput value={form.to} onChange={(v) => setForm((s) => ({ ...s, to: v }))} placeholder="e.g. Mumbai" />
              </div>
            )}
            <div>
              <FieldLabel>
                {form.type === "hotel" ? "Duration (Nights)" :
                 form.type === "destination" ? "Duration (Days)" : "Duration (Mins)"}
              </FieldLabel>
              <NumberInput value={form.nightsOrDays} onChange={(v) => setForm((s) => ({ ...s, nightsOrDays: v }))} min={1} max={1440} step={1} />
            </div>
            <div>
              <FieldLabel>Seats / Rooms Total</FieldLabel>
              <NumberInput value={form.inventoryTotal} onChange={(v) => setForm((s) => ({ ...s, inventoryTotal: v }))} min={1} max={999} step={1} />
            </div>
            {editingId && (
              <div>
                <FieldLabel>Seats / Rooms Remaining</FieldLabel>
                <NumberInput 
                  value={form.inventoryRemaining !== undefined ? form.inventoryRemaining : form.inventoryTotal} 
                  onChange={(v) => setForm((s) => ({ ...s, inventoryRemaining: v }))} 
                  min={0} 
                  max={form.inventoryTotal} 
                  step={1} 
                />
              </div>
            )}
            <div>
              <FieldLabel>Price (INR)</FieldLabel>
              <NumberInput value={form.priceAmount} onChange={(v) => setForm((s) => ({ ...s, priceAmount: v }))} min={0} max={999999} step={50} />
            </div>
            <div>
              <FieldLabel>Initial Rating</FieldLabel>
              <NumberInput value={form.rating} onChange={(v) => setForm((s) => ({ ...s, rating: v }))} min={1.0} max={5.0} step={0.1} />
            </div>
          </div>

          <div className="actions" style={{ marginTop: "24px", display: "flex", gap: "12px", alignItems: "center" }}>
            {editingId ? (
              <>
                <NeonButton onClick={() => updateListing(editingId)} disabled={busy}>
                  {busy ? "Saving..." : "Save Changes"}
                </NeonButton>
                <button
                  className="adminActionBtn"
                  type="button"
                  onClick={cancelEdit}
                  disabled={busy}
                  style={{ padding: "11px 20px", borderRadius: "99px", fontWeight: "700" }}
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <NeonButton onClick={createListing} disabled={busy}>
                  {busy ? "Creating..." : "Create Listing"}
                </NeonButton>
                <div className="hint" style={{ marginLeft: "8px" }}>New deals instantly appear in customer searches.</div>
              </>
            )}
          </div>
        </GlassCard>

        {/* Right Side: Current Listings overview */}
        <GlassCard className="splitRight" style={{ padding: "28px" }}>
          <div className="formTitle" style={{ fontSize: "1.25rem", borderBottom: "1px solid var(--border)", paddingBottom: "12px", marginBottom: "20px" }}>
            📋 Current Listings
          </div>
          {loading ? (
            <div className="hint" style={{ padding: "20px 0" }}>Loading current catalog...</div>
          ) : listings.length === 0 ? (
            <div className="hint" style={{ padding: "20px 0" }}>No deals currently active.</div>
          ) : (
            <div className="adminList">
              {listings.map((l) => (
                <div className="adminRow" key={l._id} style={{ borderColor: editingId === l._id ? "var(--primary)" : "var(--border)", boxShadow: editingId === l._id ? "0 0 15px var(--primary-alpha)" : "" }}>
                  {/* Thumbnail Image */}
                  <div className="adminRowImage" style={{ backgroundImage: `url(${listingImage(l)})` }} />
                  
                  {/* Item Detail */}
                  <div className="adminRowMain">
                    <div className="adminRowTitle" title={l.title}>{l.title}</div>
                    <div className="adminRowSub">
                      <span className={`adminTypeBadge type-${l.type}`}>{l.type}</span>
                      <span className="mono" style={{ fontWeight: "700", color: "var(--primary)", marginLeft: "4px" }}>
                        {formatINR(l.price?.amount)}
                      </span>
                      <span className="metaSep">•</span>
                      <span>
                        Stock: <b className={l.inventory?.remainingAvailable <= 5 ? "hot" : ""} style={{ color: l.inventory?.remainingAvailable <= 5 ? "#ef4444" : "var(--text-secondary)" }}>
                          {l.inventory?.remainingAvailable ?? 0}
                        </b>
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="adminRowActions">
                    <Link to={`/listing/${l._id}`} className="adminActionBtn view" title="View details">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon-svg">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                        <circle cx="12" cy="12" r="3"></circle>
                      </svg>
                      <span>View</span>
                    </Link>
                    
                    <button
                      className="adminActionBtn edit"
                      type="button"
                      onClick={() => startEdit(l)}
                      disabled={busy}
                      title="Edit deal"
                      style={{ background: editingId === l._id ? "var(--primary)" : "", color: editingId === l._id ? "white" : "" }}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon-svg">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                        <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                      </svg>
                      <span>Edit</span>
                    </button>
                    
                    <button
                      className="adminActionBtn delete"
                      type="button"
                      onClick={() => deleteListing(l._id)}
                      disabled={busy}
                      title="Delete deal"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="icon-svg">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        <line x1="10" y1="11" x2="10" y2="17"></line>
                        <line x1="14" y1="11" x2="14" y2="17"></line>
                      </svg>
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="actions" style={{ marginTop: "24px" }}>
            <NeonButton onClick={refresh} disabled={busy}>
              Refresh Catalog
            </NeonButton>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

function TopNav({ token, user, onLogout, darkMode, onDarkModeToggle }) {
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.profileContainer')) {
        setShowProfile(false);
      }
    };

    if (showProfile) {
      document.addEventListener('click', handleClickOutside);
    }

    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, [showProfile]);

  return (
    <div className="topNav">
      <div className="topNavInner">
        <Link to="/" className="brand">
          <img src="/assets/logos/trip-planner-logo.svg" alt="Trip Planner" className="brandLogo" />
          <span className="brandText">TripPlanner</span>
        </Link>

        <div className="navLinks">
          <Link to="/" className="navLink">
            Home
          </Link>
          <Link to="/bookings" className="navLink">
            My Bookings
          </Link>
          {user?.role === "admin" && (
            <Link to="/admin" className="navLink adminLink" style={{ color: "var(--secondary)" }}>
              🔑 Admin Panel
            </Link>
          )}
          <button
            onClick={onDarkModeToggle}
            className="navLink"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "12px 20px",
              fontSize: "1.2rem",
            }}
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            type="button"
          >
            {darkMode ? "☀️" : "🌙"}
          </button>
          {!token ? (
            <Link to="/login" className="navLink">
              Sign In
            </Link>
          ) : (
            <div className="profileContainer">
              <button
                className="profileButton"
                onClick={() => setShowProfile(!showProfile)}
                type="button"
              >
                <span className="profileName">{user?.name ? `Hi, ${user.name}` : "Account"}</span>
                <span className="profileArrow">{showProfile ? "▲" : "▼"}</span>
              </button>
              {showProfile && (
                <div className="profileDropdown">
                  <div className="profileHeader">
                    <div className="profileAvatarLarge">
                      {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </div>
                    <div>
                      <div className="profileNameLarge">{user?.name || "User"}</div>
                      <div className="profileEmail">{user?.email || ""}</div>
                    </div>
                  </div>
                  <div className="profileActions">
                    {user?.role === "admin" && (
                      <Link to="/admin" className="profileLink" style={{ color: "var(--secondary)", fontWeight: "bold" }} onClick={() => setShowProfile(false)}>
                        🔑 Admin Dashboard
                      </Link>
                    )}
                    <Link to="/profile" className="profileLink" onClick={() => setShowProfile(false)}>
                      My Profile
                    </Link>
                    <Link to="/bookings" className="profileLink" onClick={() => setShowProfile(false)}>
                      My Bookings
                    </Link>
                    <button className="profileLogout" type="button" onClick={() => { onLogout(); setShowProfile(false); }}>
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const navigate = useNavigate();
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [user, setUser] = useState(null);
  const [authSuccess, setAuthSuccess] = useState("");
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("darkMode");
    return saved ? JSON.parse(saved) : false;
  });

  // Apply dark mode to document
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.setAttribute("data-theme", "dark");
    } else {
      root.removeAttribute("data-theme");
    }
    localStorage.setItem("darkMode", JSON.stringify(darkMode));
  }, [darkMode]);

  const axiosAuth = useMemo(() => {
    const instance = axios.create({ baseURL: API_URL });
    instance.interceptors.request.use((config) => {
      const t = localStorage.getItem("token");
      if (t) config.headers = { ...config.headers, Authorization: `Bearer ${t}` };
      return config;
    });
    return instance;
  }, []);

  const fetchMe = async () => {
    const t = localStorage.getItem("token");
    if (!t) return;
    const res = await axiosAuth.get("/api/auth/me");
    setUser(res.data?.user || null);
  };

  useEffect(() => {
    const run = async () => {
      if (token) {
        try {
          await fetchMe();
        } catch {
          localStorage.removeItem("token");
          setToken("");
          setUser(null);
        }
      }
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const onAuth = (t, u, message = "Welcome back!") => {
    localStorage.setItem("token", t);
    setToken(t);
    setUser(u);
    setAuthSuccess(message);
    setTimeout(() => setAuthSuccess(""), 3000);
  };

  const onLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setUser(null);
    setAuthSuccess("");
  };

  const handleSearch = (payload) => {
    const sp = new URLSearchParams();
    sp.set("type", payload.type);
    sp.set("from", payload.from || "");
    if (payload.to) sp.set("to", payload.to);
    if (payload.date) sp.set("date", payload.date);
    setNavKey((k) => k + 1);
    navigate(`/search?${sp.toString()}`);
  };

  const initialFrom = "Delhi";
  const initialTo = "Goa";
  const initialDate = ymd(todayPlus(30));

  const [navKey, setNavKey] = useState(0);

  return (
    <div className="appRoot">
      {authSuccess ? (
        <div className="authSuccess">
          <div className="authSuccessInner">
            <span className="authSuccessIcon">✓</span>
            {authSuccess}
          </div>
        </div>
      ) : null}
      <TopNav token={token} user={user} onLogout={onLogout} darkMode={darkMode} onDarkModeToggle={() => setDarkMode(!darkMode)} />
      <Routes>
        <Route
          path="/"
          element={
            <Home
              user={user}
              initialFrom={initialFrom}
              initialTo={initialTo}
              initialDate={initialDate}
              onSearch={handleSearch}
            />
          }
        />
        <Route path="/search" element={<SearchResults token={token} key={navKey} />} />
        <Route path="/listing/:id" element={<ListingPage token={token} />} />
        <Route path="/payment" element={<PaymentPage token={token} />} />
        <Route path="/trains" element={<TrainsPage onSearch={handleSearch} />} />
        <Route path="/buses" element={<BusesPage onSearch={handleSearch} />} />
        <Route path="/hotels" element={<HotelsPage onSearch={handleSearch} />} />
        <Route path="/destinations" element={<DestinationsPage onSearch={handleSearch} />} />
        <Route path="/packages" element={<DestinationsPage onSearch={handleSearch} />} />
        <Route path="/login" element={<LoginPage onAuth={onAuth} token={token} user={user} />} />
        <Route path="/register" element={<RegisterPage onAuth={onAuth} />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/bookings"
          element={
            <RequireAuth token={token} user={user}>
              <MyBookings token={token} />
            </RequireAuth>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireAuth token={token} user={user}>
              <ProfilePage token={token} user={user} onAuth={onAuth} />
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAdmin token={token} user={user}>
              <AdminPage token={token} />
            </RequireAdmin>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <div className="footer">
        <div className="footerContent">
          <div className="footerBrand">
            <img src="/assets/logos/trip-planner-logo.svg" alt="Trip Planner" className="footerLogo" />
            <span className="footerName">TripPlanner</span>
          </div>
          <div className="footerLinks">
            <a href="#" className="footerLink">About Us</a>
            <a href="#" className="footerLink">Contact</a>
            <a href="#" className="footerLink">Support</a>
            <a href="#" className="footerLink">Terms</a>
            <a href="#" className="footerLink">Privacy</a>
          </div>
          <div className="footerCopyright">
            © 2024 TripPlanner. All rights reserved. | Made with ❤️ for travelers
          </div>
        </div>
      </div>
    </div>
  );
}


