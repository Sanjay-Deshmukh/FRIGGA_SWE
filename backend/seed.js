require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Event = require('./models/Event');
const RSVP = require('./models/RSVP');

const daysFromNow = (days) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

const seedDatabase = async () => {
  if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
    console.error('Refusing to seed in production without --force flag.');
    process.exit(1);
  }

  await connectDB();
  console.log('Clearing existing Eventify collections...');

  await Promise.all([RSVP.deleteMany({}), Event.deleteMany({}), User.deleteMany({})]);

  console.log('Creating sample users...');
  const [admin, priya, marcus, alex, maya] = await User.create([
    {
      name: 'Eventify Admin',
      email: process.env.SEED_ADMIN_EMAIL || 'admin@eventify.app',
      password: process.env.SEED_ADMIN_PASSWORD || 'AdminPass123!',
      role: 'admin',
    },
    {
      name: 'Priya Sharma',
      email: process.env.SEED_ORGANIZER1_EMAIL || 'priya@eventify.app',
      password: process.env.SEED_ORGANIZER1_PASSWORD || 'Organizer123!',
      role: 'organizer',
    },
    {
      name: 'Marcus Chen',
      email: process.env.SEED_ORGANIZER2_EMAIL || 'marcus@eventify.app',
      password: process.env.SEED_ORGANIZER2_PASSWORD || 'Organizer123!',
      role: 'organizer',
    },
    {
      name: 'Alex Rivera',
      email: process.env.SEED_USER1_EMAIL || 'alex@eventify.app',
      password: process.env.SEED_USER1_PASSWORD || 'Attendee123!',
      role: 'user',
    },
    {
      name: 'Maya Patel',
      email: process.env.SEED_USER2_EMAIL || 'maya@eventify.app',
      password: process.env.SEED_USER2_PASSWORD || 'Attendee123!',
      role: 'user',
    },
  ]);

  console.log('Creating sample events...');
  const eventsData = [
    {
      title: 'React & AI Engineering Summit 2027',
      description:
        'A full-day technical conference exploring modern React Server Components, agentic developer workflows, streaming UI architectures, and real-world LLM production patterns. Includes live demos, architectural deep dives, lightning talks, and an open networking mixer with staff engineers from leading product teams.',
      category: 'Technology',
      image:
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
      date: daysFromNow(12),
      startTime: '09:30',
      endTime: '17:30',
      location: 'Apex Convention Hall, Indiranagar',
      city: 'Bengaluru',
      capacity: 150,
      organizer: priya._id,
    },
    {
      title: 'Midnight Indie & Acoustic Sessions',
      description:
        'An intimate open-air evening celebrating independent songwriters, indie folk trios, and ambient electronic sets under warm string lights. Bring your friends for great sound engineering, artisanal coffee and food stalls, and an unforgettable community vibe.',
      category: 'Music',
      image:
        'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
      date: daysFromNow(7),
      startTime: '18:30',
      endTime: '22:30',
      location: 'The Courtyard Amphitheatre',
      city: 'Mumbai',
      capacity: 80,
      organizer: marcus._id,
    },
    {
      title: 'City Sunrise Half Marathon & Wellness Run',
      description:
        'Lace up for our annual community 5K, 10K, and half marathon along the scenic waterfront promenade. Professionally timed bibs, hydration checkpoints every 2 km, post-run stretching led by certified coaches, and finisher medals for every participant.',
      category: 'Sports',
      image:
        'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=1200&q=80',
      date: daysFromNow(19),
      startTime: '05:45',
      endTime: '09:30',
      location: 'Marina Promenade Gate 2',
      city: 'Chennai',
      capacity: 250,
      organizer: marcus._id,
    },
    {
      title: 'Founders & Product Leaders Breakfast',
      description:
        'An interactive roundtable connecting early-stage founders, design leads, and product managers to share honest lessons on activation, pricing, enterprise pilots, and scaling resilient engineering teams without burning out.',
      category: 'Business',
      image:
        'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1200&q=80',
      date: daysFromNow(10),
      startTime: '08:30',
      endTime: '11:00',
      location: 'Northstar Innovation Hub, Floor 6',
      city: 'Hyderabad',
      capacity: 40,
      organizer: priya._id,
    },
    {
      title: 'Hands-On System Design Workshop',
      description:
        'Move past abstract diagrams and design real distributed systems step by step. Together we will whiteboard rate limiters, event-driven booking pipelines, database sharding strategies, and graceful degradation patterns with peer feedback.',
      category: 'Education',
      image:
        'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?auto=format&fit=crop&w=1200&q=80',
      date: daysFromNow(15),
      startTime: '10:00',
      endTime: '15:00',
      location: 'Studio 4B, LearnCraft Campus',
      city: 'Pune',
      capacity: 35,
      organizer: priya._id,
    },
    {
      title: 'Rooftop Stand-Up Comedy & Improv Night',
      description:
        'End your week laughing with a curated lineup of sharp local comedians and a fast-paced audience-suggested improv finale. Doors open 30 minutes prior to showtime for seating and mocktails.',
      category: 'Entertainment',
      image:
        'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1200&q=80',
      date: daysFromNow(5),
      startTime: '19:30',
      endTime: '22:00',
      location: 'Skyline Terrace Lounge',
      city: 'Bengaluru',
      capacity: 60,
      organizer: marcus._id,
    },
    {
      title: 'Contemporary Digital Art & Design Showcase',
      description:
        'Experience interactive projection installations, kinetic typography prints, and generative sculptures created by 18 independent designers and creative coders. Meet the artists during the evening gallery walkthrough.',
      category: 'Arts',
      image:
        'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=1200&q=80',
      date: daysFromNow(24),
      startTime: '16:00',
      endTime: '20:30',
      location: 'Pavilion Gallery, Kala District',
      city: 'New Delhi',
      capacity: 120,
      organizer: marcus._id,
    },
    {
      title: 'VIP Cloud Architecture Fireside (Sold Out)',
      description:
        'A tightly capped executive fireside chat on multi-region reliability, zero-downtime migrations, and FinOps guardrails. Capacity is intentionally limited to keep the discussion focused and candid.',
      category: 'Technology',
      image:
        'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80',
      date: daysFromNow(8),
      startTime: '17:00',
      endTime: '19:00',
      location: 'Summit Boardroom, Tower A',
      city: 'Bengaluru',
      capacity: 2,
      organizer: priya._id,
    },
    {
      title: 'Design Systems & Accessibility Clinic',
      description:
        'Bring your Figma tokens or React components for a collaborative accessibility audit. We cover WCAG AA contrast, keyboard navigation traps, focus rings, screen reader announcements, and scalable token governance.',
      category: 'Education',
      image:
        'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=1200&q=80',
      date: daysFromNow(30),
      startTime: '11:00',
      endTime: '14:30',
      location: 'Pixel Loft, Koramangala',
      city: 'Bengaluru',
      capacity: 45,
      organizer: priya._id,
    },
    {
      title: 'Autumn Tech & Creators Mixer 2026',
      description:
        'A past community mixer where engineers, product designers, filmmakers, and indie hackers gathered to showcase side projects and share lessons learned from launching products to their first thousand users.',
      category: 'Networking',
      image:
        'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80',
      date: daysFromNow(-14),
      startTime: '18:00',
      endTime: '21:00',
      location: 'Harbor Loft Co-working',
      city: 'Mumbai',
      capacity: 70,
      organizer: marcus._id,
    },
  ];

  const createdEvents = await Event.insertMany(eventsData);

  const [
    reactSummit,
    musicNight,
    marathon,
    foundersBreakfast,
    systemDesign,
    comedyNight,
    _artShowcase,
    soldOutFireside,
    _accessibilityClinic,
    pastMixer,
  ] = createdEvents;

  console.log('Creating sample RSVPs...');
  const rsvpRecords = [
    // Fill the 2-seat fireside event to capacity for full-event testing
    { user: priya._id, event: soldOutFireside._id, status: 'confirmed' },
    { user: marcus._id, event: soldOutFireside._id, status: 'confirmed' },

    // Alex Rivera's RSVPs (upcoming + completed + cancelled)
    { user: alex._id, event: reactSummit._id, status: 'confirmed' },
    { user: alex._id, event: musicNight._id, status: 'confirmed' },
    { user: alex._id, event: pastMixer._id, status: 'confirmed' },
    { user: alex._id, event: comedyNight._id, status: 'cancelled' },

    // Maya Patel's RSVPs
    { user: maya._id, event: reactSummit._id, status: 'confirmed' },
    { user: maya._id, event: foundersBreakfast._id, status: 'confirmed' },
    { user: maya._id, event: systemDesign._id, status: 'confirmed' },
    { user: maya._id, event: marathon._id, status: 'confirmed' },
    { user: maya._id, event: pastMixer._id, status: 'confirmed' },

    // Organizer attending peer events
    { user: priya._id, event: musicNight._id, status: 'confirmed' },
    { user: marcus._id, event: reactSummit._id, status: 'confirmed' },
  ];

  await RSVP.insertMany(rsvpRecords);

  // Sync registeredCount accurately from confirmed RSVPs
  for (const event of createdEvents) {
    const count = await RSVP.countDocuments({ event: event._id, status: 'confirmed' });
    await Event.findByIdAndUpdate(event._id, { $set: { registeredCount: count } });
  }

  console.log('\nSeed completed successfully!');
  console.log(`Users created: 5 | Events created: ${createdEvents.length} | RSVPs created: ${rsvpRecords.length}`);
  console.log('-------------------------------------------');
  console.log('Sample Accounts (from seed defaults):');
  console.log(`  Admin:       ${admin.email}`);
  console.log(`  Organizer 1: ${priya.email}`);
  console.log(`  Organizer 2: ${marcus.email}`);
  console.log(`  User 1:      ${alex.email}`);
  console.log(`  User 2:      ${maya.email}`);
  console.log('See README.md for documented local dev passwords.');
  console.log('-------------------------------------------');
};

seedDatabase()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
