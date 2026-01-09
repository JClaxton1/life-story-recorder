// Configuration Template
// Copy this file to config.js and fill in your actual credentials
// config.js is gitignored and will NOT be committed to GitHub

// Storage Configuration
// Choose your storage method: 'supabase', 'email', or 'download'
// Default is 'download' (works immediately, no setup needed)

const STORAGE_METHOD = 'supabase'; // Change to 'supabase' or 'email' for cloud storage

// ============================================
// AI Conversation Features (Optional)
// ============================================
// Enable AI-powered conversational questions
// Get your API key from: https://platform.openai.com/api-keys
const AI_CONFIG = {
    enabled: false, // Set to true to enable AI conversations
    apiKey: 'YOUR_OPENAI_API_KEY', // Your OpenAI API key (starts with sk-)
    model: 'gpt-3.5-turbo', // 'gpt-3.5-turbo' (cheaper) or 'gpt-4' (better quality)
    useHybrid: true // Use AI + pre-set questions, or AI-only
};

// Note: AI features cost ~$0.50-$1.00 per complete interview
// Transcription: ~$0.006 per minute
// Questions: ~$0.01-0.02 per question

// ============================================
// OPTION 1: Supabase (FREE - 1GB storage)
// ============================================
// Get your credentials from: https://supabase.com/dashboard
const SUPABASE_CONFIG = {
    url: 'YOUR_SUPABASE_URL', // e.g., 'https://xxxxx.supabase.co'
    anonKey: 'YOUR_SUPABASE_ANON_KEY', // Public anon key (safe to expose)
    bucketName: 'recordings' // Storage bucket name
};

// ============================================
// OPTION 2: Email (FREE - No storage needed)
// ============================================
// Uses EmailJS (free tier: 200 emails/month)
// Sign up at: https://www.emailjs.com/
const EMAIL_CONFIG = {
    serviceId: 'YOUR_EMAILJS_SERVICE_ID',
    templateId: 'YOUR_EMAILJS_TEMPLATE_ID',
    publicKey: 'YOUR_EMAILJS_PUBLIC_KEY',
    recipientEmail: 'your-email@example.com' // Your email to receive recordings
};

// ============================================
// OPTION 3: Download Only (FREE - No cloud)
// ============================================
// Files download directly to iPad, then can be shared via email/WhatsApp
// No configuration needed for this option

// ============================================
// Legacy Firebase (if you upgrade later)
// ============================================
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Initialize Firebase (only if using Firebase)
if (STORAGE_METHOD === 'firebase' && typeof firebase !== 'undefined') {
    firebase.initializeApp(firebaseConfig);
}

