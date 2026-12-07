import 'dotenv/config';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { User, Service, Booking, Notification } from './models/index.js';

const CENTER = { lat: 12.9716, lng: 77.5946 }; // Bengaluru – change freely

const SERVICES = [
  { name: 'Electrician', icon: 'Zap', color: 'amber', basePrice: 399, description: 'Wiring, switches, fans, lighting and fault repairs.' },
  { name: 'Plumber', icon: 'Droplets', color: 'sky', basePrice: 349, description: 'Leaks, taps, pipelines, bathroom & kitchen fittings.' },
  { name: 'Home Cleaning', icon: 'Sparkles', color: 'teal', basePrice: 799, description: 'Deep cleaning for kitchens, bathrooms and living spaces.' },
  { name: 'AC Repair', icon: 'Snowflake', color: 'cyan', basePrice: 599, description: 'AC service, gas refill, installation and repair.' },
  { name: 'Carpenter', icon: 'Hammer', color: 'orange', basePrice: 449, description: 'Furniture repair, assembly, doors, cupboards and more.' },
  { name: 'Painting', icon: 'PaintRoller', color: 'violet', basePrice: 1299, description: 'Interior and exterior painting with clean finishing.' },
  { name: 'Appliance Repair', icon: 'WashingMachine', color: 'indigo', basePrice: 499, description: 'Washing machine, fridge, microwave and more.' },
  { name: 'Pest Control', icon: 'Bug', color: 'rose', basePrice: 899, description: 'Safe treatments for cockroaches, termites, rodents.' },
];

const PROS = [
  ['Rahul Sharma', 'Electrician', 8, 4.8, 124, 'Certified electrician • safe, neat work'],
  ['Imran Khan', 'Electrician', 5, 4.6, 87, 'Fast fault-finding & fan installs'],
  ['Suresh Kumar', 'Plumber', 10, 4.9, 203, 'Leak specialist with 10 years of experience'],
  ['Arjun Reddy', 'Plumber', 4, 4.5, 56, 'Bathroom fittings & pipelines'],
  ['Priya Nair', 'Home Cleaning', 6, 4.9, 310, 'Deep-clean expert with eco-friendly products'],
  ['Meera Joshi', 'Home Cleaning', 3, 4.7, 98, 'Kitchen & bathroom specialist'],
  ['Vikram Singh', 'AC Repair', 9, 4.8, 176, 'All brands • gas refill • installation'],
  ['Anil Gowda', 'Carpenter', 12, 4.7, 142, 'Custom furniture & quick repairs'],
  ['Deepak Verma', 'Painting', 7, 4.6, 73, 'Interior & texture painting'],
  ['Farhan Ali', 'Appliance Repair', 6, 4.7, 119, 'Washing machine & refrigerator expert'],
  ['Kiran Patil', 'Pest Control', 5, 4.8, 90, 'Odourless, child-safe pest treatments'],
  ['Sneha Rao', 'AC Repair', 4, 4.5, 41, 'Quick servicing, same-day visits'],
];

const jitter = (n) => (Math.random() - 0.5) * n;

export async function seedDatabase({ demoData = true } = {}) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!demoData && (!adminEmail || !adminPassword)) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD are required when demo data is disabled.');
  }

  const services = await Service.insertMany(SERVICES.map((s) => ({ ...s })));
  const byName = Object.fromEntries(services.map((s) => [s.name, s]));

  await User.create({
    name: 'Domestic-Gap Admin',
    email: demoData ? 'admin@domesticgap.com' : adminEmail.toLowerCase(),
    password: demoData ? 'Admin@123' : adminPassword,
    role: 'admin',
    phone: '9000000000',
  });
  if (!demoData) return;

  const customer = await User.create({
    name: 'Aarav Mehta', email: 'customer@demo.com', password: 'Password@123', role: 'customer', phone: '9876543210',
    addresses: [{ label: 'Home', line: '12, 5th Cross, Indiranagar, Bengaluru', city: 'Bengaluru', lat: CENTER.lat + 0.004, lng: CENTER.lng + 0.03 }],
  });
  await User.create({ name: 'Neha Kapoor', email: 'neha@demo.com', password: 'Password@123', role: 'customer', phone: '9876500000' });

  const providers = [];
  for (let i = 0; i < PROS.length; i++) {
    const [name, cat, exp, rating, reviews, headline] = PROS[i];
    providers.push(await User.create({
      name, email: i === 0 ? 'provider@demo.com' : `${name.split(' ')[0].toLowerCase()}@demo.com`, password: 'Password@123',
      role: 'provider', phone: `98${String(10000000 + i * 137).slice(0, 8)}`,
      provider: {
        category: byName[cat]._id, headline, bio: `${name} brings ${exp} years of hands-on experience in ${cat.toLowerCase()} services across the city. Punctual, polite and committed to clean work.`,
        experience: exp, hourlyRate: byName[cat].basePrice + Math.round(Math.random() * 3) * 50,
        isOnline: i !== 3 && i !== 9, isVerified: true, verificationStatus: 'approved',
        rating, reviewCount: reviews, jobsCompleted: reviews + 20,
        location: { type: 'Point', coordinates: [CENTER.lng + jitter(0.07), CENTER.lat + jitter(0.07)] },
      },
    }));
  }
  // a pending provider for the admin verification queue
  await User.create({
    name: 'Rohan Das', email: 'rohan@demo.com', password: 'Password@123', role: 'provider', phone: '9811111111',
    provider: { category: byName['Plumber']._id, headline: 'New professional on Domestic-Gap', experience: 3, hourlyRate: 350, verificationStatus: 'pending' },
  });

  // Historical bookings so dashboards & charts have data
  const statuses = ['completed', 'completed', 'completed', 'completed', 'cancelled'];
  for (let i = 0; i < 40; i++) {
    const p = providers[Math.floor(Math.random() * providers.length)];
    const svc = services.find((s) => String(s._id) === String(p.provider.category));
    const daysAgo = Math.floor(Math.random() * 14);
    const when = new Date(Date.now() - daysAgo * 864e5 - Math.random() * 6e7);
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const price = Math.max(svc.basePrice, p.provider.hourlyRate);
    const commission = Math.round(price * 0.15);
    const b = await Booking.create({
      customer: i % 5 === 0 ? (await User.findOne({ email: 'neha@demo.com' }))._id : customer._id,
      provider: p._id, service: svc._id,
      address: { line: '12, 5th Cross, Indiranagar, Bengaluru', lat: customer.addresses[0].lat, lng: customer.addresses[0].lng },
      scheduledAt: when, status, price, commission,
      timeline: [{ status: 'confirmed', at: when }, ...(status === 'completed' ? ['assigned', 'on_the_way', 'arrived', 'in_progress', 'completed'].map((s) => ({ status: s, at: when })) : [{ status, at: when }])],
      ...(status === 'completed' && Math.random() > 0.4 ? { review: { rating: 4 + Math.round(Math.random()), comment: ['Great work, very professional!', 'On time and tidy.', 'Fixed it quickly. Recommended.'][i % 3], createdAt: when } } : {}),
    });
    await Booking.collection.updateOne({ _id: b._id }, { $set: { createdAt: when, updatedAt: when } });
  }
  await Notification.create({ user: customer._id, title: 'Welcome to Domestic-Gap 🎉', message: 'Book your first service in a few taps.', type: 'welcome' });
  await Notification.create({ user: providers[0]._id, title: 'Welcome back', message: 'Go online to start receiving booking requests.', type: 'welcome' });
}

// CLI: npm run seed  (wipes the DB!)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/domestic-gap');
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Service.init(), Booking.init()]);
  await seedDatabase();
  console.log(`\n✅ Seeded.\n  admin:    admin@domesticgap.com / Admin@123\n  customer: customer@demo.com / Password@123\n  provider: provider@demo.com / Password@123\n`);
  await mongoose.disconnect();
}
