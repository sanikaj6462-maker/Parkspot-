const http = require('http');

function req(path, method = 'GET', body = null, token = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
        ...(token ? { 'Authorization': 'Bearer ' + token } : {})
      }
    };
    const r = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch(e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });
    r.on('error', reject);
    if (payload) r.write(payload);
    r.end();
  });
}

async function testAll() {
  console.log('--- Testing API Endpoints ---');
  // 1. Health
  const h = await req('/api/health');
  console.log('1. Health check:', h.status, h.data?.status);

  // 2. Parking list
  const p = await req('/api/parking');
  console.log('2. Parking list:', p.status, 'Total spots:', p.data?.count || p.data?.data?.length);

  // 3. User Login
  const uLogin = await req('/api/auth/login', 'POST', { email: 'user@parkspot.com', password: 'password123' });
  console.log('3. User Login:', uLogin.status, 'User:', uLogin.data?.user?.name);
  const userToken = uLogin.data?.token;

  // 4. Admin Login
  const aLogin = await req('/api/auth/login', 'POST', { email: 'admin@parkspot.com', password: 'password123' });
  console.log('4. Admin Login:', aLogin.status, 'Admin:', aLogin.data?.user?.name);
  const adminToken = aLogin.data?.token;

  // 5. Admin Dashboard
  const adminDash = await req('/api/admin/dashboard', 'GET', null, adminToken);
  console.log('5. Admin Dashboard stats:', adminDash.status, adminDash.data?.data);

  // 6. User Bookings
  const userBookings = await req('/api/bookings/my', 'GET', null, userToken);
  console.log('6. User Bookings count:', userBookings.status, userBookings.data?.count || userBookings.data?.data?.length);

  // 7. Make a Booking
  const firstPark = p.data?.data?.[0];
  if (firstPark) {
    const newBooking = await req('/api/bookings', 'POST', {
      parkingId: firstPark._id,
      bookingDate: 'Tomorrow',
      startTime: '11:00 AM',
      duration: 2,
      vehicleType: 'car',
      vehicleNumber: 'KA-01-TEST',
      promoCode: 'PARK20'
    }, userToken);
    console.log('7. Create Booking:', newBooking.status, 'Ref:', newBooking.data?.data?.bookingReference, 'Total:', newBooking.data?.data?.totalAmount);
    console.log('   QR Code generated:', !!newBooking.data?.data?.qrCode);
  }

  // 8. Test Review
  if (firstPark) {
    const rev = await req('/api/reviews', 'POST', {
      parkingId: firstPark._id,
      rating: 5,
      comment: 'Excellent test review from verification script!'
    }, userToken);
    console.log('8. Create Review:', rev.status, rev.data?.success);
  }

  console.log('--- All API tests complete! ---');
}

testAll().catch(e => console.error('Test error:', e));
