# 💳 POS Payment System with OrangePay Integration

A complete Point of Sale (POS) payment system featuring React Native Android app, Node.js backend, and OrangePay payment gateway integration. Perfect for testing payment flows with PAX A35 terminal simulation.

![POS System](https://img.shields.io/badge/React%20Native-0.72.6-blue.svg)
![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)
![MongoDB](https://img.shields.io/badge/MongoDB-7+-green.svg)
![License](https://img.shields.io/badge/License-MIT-yellow.svg)

## 🎯 Features

### ✅ **Core Payment Flow**
- **Quick Test Payments**: 10 XOF, 100 XOF, 1000 XOF buttons
- **PAX A35 Terminal Simulation**: Realistic card processing
- **OrangePay Gateway Integration**: Live API with production credentials
- **Real-time Status Updates**: Socket.IO powered progress tracking
- **Receipt Generation**: Professional receipt printing

### ✅ **User Experience**
- **Progressive UI**: Step-by-step payment processing
- **Real-time Updates**: Live status changes via WebSocket
- **Error Handling**: Comprehensive error messages and recovery
- **Amount Display**: XOF to USD conversion for clarity

### ✅ **Backend Features**
- **JWT Authentication**: Secure API access
- **MongoDB Integration**: Transaction persistence
- **Winston Logging**: Detailed operation logs
- **Webhook Support**: OrangePay callback handling
- **Input Validation**: Express-validator for security

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+**
- **MongoDB** (local or cloud)
- **Android Studio** (for React Native development)
- **GitHub Account**

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/pos-payment-system.git
   cd pos-payment-system
   ```

2. **Backend Setup**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   # Edit .env with your MongoDB URI and OrangePay credentials
   npm run dev
   ```

3. **Frontend Setup**
   ```bash
   cd ../POSApp
   npm install
   npx react-native run-android
   ```

## 🔧 Configuration

### Backend Environment (.env)
```env
# Database
MONGODB_URI=mongodb://localhost:27017/pos_system

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRE=24h

# OrangePay Integration
ORANGEPAY_CLIENT_ID=BCOudZ1CCBdPJNytV9XNwUKSd9IYXYLL
ORANGEPAY_CLIENT_SECRET=ty7NY3PkFePpDxIkZPQsFBgaEyIwSxTUwYfH1SjrPfsD
ORANGEPAY_BASE_URL=https://api.orangepay.com

# Server
PORT=5000
NODE_ENV=development
```

### Android Setup
- Ensure Android SDK is installed
- Create Android Virtual Device (AVD)
- Run `npx react-native run-android`

## 💳 Payment Flow Demo

### Test a $10 Payment
1. Launch the Android app
2. Login with test credentials
3. Click **"10 XOF"** quick button
4. Click **"Start Payment - 10 XOF"**
5. Watch the complete flow:
   - Transaction Creation
   - PAX Terminal Processing
   - OrangePay Gateway Processing
   - Receipt Generation

### Flow Timeline
```
0.000s → User clicks payment
0.100s → Transaction initiated
1.000s → PAX processing (simulated)
2.000s → PAX completed
2.100s → OrangePay API call
2.500s → Payment completed
2.600s → Receipt displayed
```

## 📁 Project Structure

```
pos-payment-system/
├── POSApp/                    # React Native Android App
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── navigation/        # App navigation
│   │   ├── screens/          # App screens
│   │   │   ├── auth/         # Authentication screens
│   │   │   └── payment/      # Payment flow screens
│   │   ├── services/         # API and socket services
│   │   ├── store/            # Redux store and slices
│   │   └── types/            # TypeScript definitions
│   └── android/              # Android native code
├── backend/                   # Node.js Express API
│   ├── src/
│   │   ├── config/           # Database and environment config
│   │   ├── middleware/       # Auth and error handling
│   │   ├── models/           # MongoDB schemas
│   │   ├── routes/           # API endpoints
│   │   ├── services/         # Business logic (OrangePay, PAX)
│   │   └── server.js         # Main server file
│   └── package.json
├── payment-flow-demo.md      # Detailed payment flow documentation
└── README.md                # This file
```

## 🔐 Authentication

### Login Credentials (for testing)
```javascript
// Auto-created test merchant
Email: test@example.com
Password: test123
```

## 🌐 API Endpoints

### Authentication
- `POST /api/auth/login` - User login

### Transactions
- `POST /api/transactions/initiate` - Start payment
- `POST /api/transactions/:id/process-pax` - Process via PAX
- `POST /api/transactions/:id/process-gateway` - Process via OrangePay
- `POST /api/transactions/callback/orangepay` - OrangePay webhook

## 🛠️ Technologies Used

### Frontend
- **React Native 0.72.6** - Mobile app framework
- **TypeScript** - Type safety
- **Redux Toolkit** - State management
- **React Navigation** - Navigation
- **Socket.IO Client** - Real-time communication

### Backend
- **Node.js 18+** - Runtime environment
- **Express.js** - Web framework
- **MongoDB + Mongoose** - Database
- **JWT** - Authentication
- **Socket.IO** - Real-time updates
- **Winston** - Logging

### Payment Integration
- **OrangePay API** - Payment gateway
- **PAX A35 SDK** - Terminal simulation
- **Axios** - HTTP client

## 📊 Database Schema

### Transaction Model
```javascript
{
  merchantId: ObjectId,
  transactionId: String,      // TXN-XXXXXX
  amount: Number,            // In XOF
  currency: String,          // XOF
  status: String,            // initiated, pax_processing, completed, etc.
  paxTerminalId: String,     // PAX001
  paxTransactionRef: String,
  orangePayTransactionId: String,
  createdAt: Date,
  completedAt: Date
}
```

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test
```

### React Native Tests
```bash
cd POSApp
npm test
```

## 🚀 Deployment

### Backend Deployment
```bash
# Production build
npm run build

# Start production server
npm start
```

### Mobile App Build
```bash
# Android APK
cd POSApp/android
./gradlew assembleRelease

# iOS (if needed)
cd ../ios
npx react-native run-ios
```

## 🔒 Security Features

- **JWT Authentication** with expiration
- **Input Validation** using express-validator
- **Environment Variables** for sensitive data
- **HTTPS Enforcement** in production
- **Rate Limiting** on API endpoints
- **CORS Configuration** for cross-origin requests

## 📈 Performance

- **Real-time Updates** via Socket.IO
- **Optimized Bundle** for mobile
- **Lazy Loading** for screens
- **Connection Pooling** for database
- **Caching** for frequent queries

## 🐛 Troubleshooting

### Common Issues

**Backend won't start:**
```bash
# Check MongoDB connection
mongosh
# Verify environment variables
cat .env
```

**React Native build fails:**
```bash
# Clear cache
cd POSApp
npx react-native start --reset-cache
```

**OrangePay API errors:**
- Verify credentials in `.env`
- Check API endpoint URLs
- Review OrangePay dashboard for account status

## 📝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **OrangePay** for payment gateway services
- **PAX Technology** for POS terminal solutions
- **React Native Community** for excellent documentation
- **MongoDB** for reliable database services

## 📞 Support

For support and questions:
- Create an issue in this repository
- Check the [payment-flow-demo.md](payment-flow-demo.md) for detailed documentation
- Review the code comments for implementation details

---

**🎯 Ready to test payments?** Just run the setup commands above and click "10 XOF" to see your POS system in action!
