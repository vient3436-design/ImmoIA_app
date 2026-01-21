# ImmoIA - Intelligent Property Management Platform

## Project Overview

**ImmoIA** is a modern real estate platform built with React, TypeScript, and Supabase. It provides intelligent property search, AI-powered assistance, and secure authentication for property seekers and professionals.

## Key Features

- 🔐 **Secure Authentication**: Supabase authentication with email/password, OAuth, and phone OTP
- 🤖 **AI Assistant**: Property-specific AI assistance powered by Claude
- 🏠 **Property Management**: Create listings, manage properties, and track analytics
- 📧 **Email Notifications**: Automated notifications via Resend
- 🌐 **Multi-language Support**: French and English interfaces
- 📱 **Responsive Design**: Mobile-first approach with Tailwind CSS
- ✅ **Verification System**: Multi-level property and user verification

## How can I edit this code?

There are several ways of editing your application.

**Use your preferred IDE**

Clone this repo and work locally using your own IDE. All changes pushed to the repository will be deployed automatically.

The only requirement is having Node.js & npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**


Follow these steps:

```sh
# Step 1: Clone the repository
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory
cd linklocat

# Step 3: Install dependencies
npm install
# or using bun
bun install

# Step 4: Set up environment variables
# Create a .env.local file with:
# VITE_SUPABASE_URL=your_supabase_url
# VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_key

# Step 5: Start the development server
npm run dev
# or
bun dev
```

## Technology Stack

### Frontend
- **Vite**: Ultra-fast build tool and dev server
- **React 18.3**: UI library with Hooks and Suspense
- **TypeScript**: Type-safe JavaScript
- **Tailwind CSS**: Utility-first CSS framework
- **shadcn-ui**: High-quality accessible components
- **React Router**: Client-side routing
- **Framer Motion**: Animation library
- **React Hook Form + Zod**: Form validation

### Backend
- **Supabase**: PostgreSQL database and authentication
- **Deno Edge Functions**: Serverless functions for AI and notifications
- **Resend**: Email delivery service
- **Claude API**: AI-powered property analysis

### Features & Integrations
- 🔐 Multi-method Authentication (Email, OAuth, Phone OTP)
- 🤖 AI-powered property recommendations
- 📸 Image enhancement with AI
- 📧 Automated email notifications
- 🗺️ Property location mapping
- 📊 Analytics and insights
- 🌍 Multi-language support (FR/EN)

## Getting Started

### Prerequisites
- Node.js 18+ and npm/bun
- Supabase account (free tier available)
- Environment variables configured

### Environment Setup

Create a `.env.local` file in the root directory:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-key
```

Backend functions require:
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
RESEND_API_KEY=your-resend-key
```

## Project Structure

```
src/
├── components/        # Reusable React components
├── pages/            # Page components (routes)
├── contexts/         # React Context for global state
├── hooks/            # Custom React hooks
├── services/         # API and business logic
├── lib/              # Utilities and helpers
├── integrations/     # Third-party service integrations
└── assets/           # Static assets

supabase/
├── functions/        # Edge Functions (Deno)
├── migrations/       # Database migrations
└── config.toml       # Supabase configuration
```

## Development Commands

```sh
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run linter
npm run lint

# Format code
npm run format
```

## Authentication Flow

ImmoIA supports multiple authentication methods:

1. **Email/Password**: Traditional email signup and login
2. **OAuth**: Google and other providers via Supabase
3. **Phone OTP**: SMS-based one-time passwords
4. **Password Reset**: Secure password recovery flow

All authentication is handled through Supabase with centralized service layer in `src/services/supabaseService.ts`.

## API Architecture

The application uses a centralized service layer pattern:

- `src/services/supabaseService.ts`: All Supabase API calls
- Backend Edge Functions: AI and notification services
- React Context: Global state management

See [AUTHENTICATION.md](./AUTHENTICATION.md) for detailed documentation.

## Deployment

### Vercel (Recommended)

```bash
vercel deploy
```

### Other Platforms

The application is a static SPA built with Vite. Deploy the `dist/` directory to any static hosting:
- Netlify
- GitHub Pages
- AWS S3
- Google Cloud Storage

## Support & Documentation

- [Authentication Guide](./AUTHENTICATION.md)
- [Setup Guide](./SETUP_GUIDE.md)
- [Supabase Docs](https://supabase.com/docs)
- [React Documentation](https://react.dev)

## License

This project is proprietary. All rights reserved.

---

Built with ❤️ for the real estate community

To connect a domain, navigate to Project > Settings > Domains and click Connect Domain.

Read more here: [Setting up a custom domain](https://docs.immoia.cam/features/custom-domain#custom-domain)
