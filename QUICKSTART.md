     # Quick Start Guide - Authentication System

## 🚀 5-Minute Setup

### Step 1: Verify Environment Variables
```bash
# Check your .env.local file has:
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-public-key
```

### Step 2: Test Login Page
```bash
npm run dev
# Navigate to http://localhost:8080/auth
```

### Step 3: Try All Auth Methods
- [ ] Email/Password Login
- [ ] Email/Password Signup
- [ ] Forgot Password
- [ ] Phone OTP
- [ ] Google OAuth

### Step 4: Test Protected Routes
```bash
# Logout first
# Try accessing http://localhost:8080/dashboard
# Should redirect to /auth
```

---

## 🔑 Using the Service

### Import the Service
```typescript
import * as authService from "@/services/supabaseService";
```

### Common Operations

#### Sign Up
```typescript
const result = await authService.signUp({
  email: "user@example.com",
  password: "password123",
  fullName: "John Doe",
  whatsappNumber: "+1234567890",
});

if (result.success) {
  console.log("User:", result.user);
} else {
  console.error("Error:", result.error);
}
```

#### Sign In
```typescript
const result = await authService.signIn({
  email: "user@example.com",
  password: "password123",
});

if (result.success) {
  navigate("/");
} else {
  toast.error(result.error);
}
```

#### Get Error Message
```typescript
const friendlyMessage = authService.getErrorMessage(result, "en");
// Returns: "Email or password is incorrect."

const messageFR = authService.getErrorMessage(result, "fr");
// Returns: "L'email ou le mot de passe est incorrect."
```

#### Password Reset
```typescript
const result = await authService.resetPasswordRequest("user@example.com");

if (result.success) {
  toast.success("Check your email for reset link!");
}
```

#### Send OTP
```typescript
const result = await authService.sendOTP("+237600000000");

if (result.success) {
  // Show OTP verification form
}
```

#### Verify OTP
```typescript
const result = await authService.verifyOTP("+237600000000", "123456");

if (result.success) {
  navigate("/");
}
```

#### Sign Out
```typescript
const { signOut } = useAuth();
await signOut();
navigate("/");
```

---

## 🛡️ Protecting Routes

### Wrap Protected Routes
```typescript
import { ProtectedRoute } from "@/components/ProtectedRoute";

// In App.tsx
<Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  }
/>
```

### Check Auth in Components
```typescript
import { useAuth } from "@/contexts/AuthContext";

const MyComponent = () => {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) return <Spinner />;
  if (!isAuthenticated) return <Navigate to="/auth" />;

  return <div>Logged in as {user?.email}</div>;
};
```

---

## 📱 Building UI

### With Hook
```typescript
const { user, loading, isAuthenticated, error, signOut } = useAuth();

// Use in template
{isAuthenticated && (
  <button onClick={signOut}>Logout</button>
)}
```

### With Service
```typescript
import * as authService from "@/services/supabaseService";

// Use in functions
const result = await authService.signIn(credentials);
```

---

## 🧪 Testing Scenarios

### Scenario 1: Complete Signup Flow
```
1. Go to /auth
2. Click "Sign up"
3. Fill form with:
   - Name: "Test User"
   - Email: "test@example.com"
   - Password: "secure123"
   - WhatsApp: "+237600000000" (optional)
4. Click "Sign up"
5. Should redirect to home with onboarding
```

### Scenario 2: Password Reset Flow
```
1. Go to /auth
2. Click "Forgot password?"
3. Enter email: "test@example.com"
4. Click "Send reset link"
5. Check email for reset link
6. Click link in email
7. Set new password
8. Should be able to login with new password
```

### Scenario 3: Protected Route
```
1. Logout completely
2. Go to http://localhost:8080/dashboard
3. Should redirect to /auth
4. Login with email/password
5. Should show dashboard
```

### Scenario 4: Session Persistence
```
1. Login with email/password
2. Refresh page
3. Should still be logged in
4. Check localStorage (theme, language)
5. Close browser tab
6. Reopen
7. Should still be logged in
```

---

## ⚠️ Troubleshooting

### "Cannot find module supabaseService"
**Solution**: Ensure you imported correctly:
```typescript
import * as authService from "@/services/supabaseService";
// or
import { signUp } from "@/services/supabaseService";
```

### "useAuth must be used within AuthProvider"
**Solution**: Make sure `<AuthProvider>` wraps your app (it does in App.tsx)

### "Session not persisting"
**Solution**: 
- Check Supabase URL and keys are correct
- Check browser localStorage is enabled
- Clear browser cache and try again

### "Password reset email not received"
**Solution**:
- Check spam folder
- Verify email template is configured in Supabase
- Check Supabase email logs

### "Google OAuth not working"
**Solution**:
- Verify Google OAuth credentials in Supabase
- Check redirect URL is in allowed list
- For localhost: add `http://localhost:8080/`

---

## 📝 Common Code Snippets

### Login Button Component
```typescript
import { useState } from "react";
import * as authService from "@/services/supabaseService";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";

export const LoginButton = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const { language } = useLanguage();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const result = await authService.signIn({ email, password });

    if (result.success) {
      toast({ title: "Login successful!" });
    } else {
      const msg = authService.getErrorMessage(result, language);
      toast({ variant: "destructive", description: msg });
    }

    setLoading(false);
  };

  return (
    <form onSubmit={handleLogin}>
      <input value={email} onChange={(e) => setEmail(e.target.value)} />
      <input value={password} onChange={(e) => setPassword(e.target.value)} />
      <button disabled={loading}>{loading ? "Loading..." : "Login"}</button>
    </form>
  );
};
```

### Logout Button Component
```typescript
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

export const LogoutButton = () => {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  return <button onClick={handleLogout}>Logout</button>;
};
```

### Protected Dashboard Component
```typescript
import { useAuth } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";

export const Dashboard = () => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" />;
  }

  return (
    <div>
      <h1>Dashboard</h1>
      <p>Welcome, {user?.email}!</p>
    </div>
  );
};
```

---

## 🔗 API Reference

### authService.signUp(data)
```typescript
interface SignUpData {
  email: string;
  password: string;
  fullName?: string;
  whatsappNumber?: string;
  redirectTo?: string;
}

interface SignUpResult {
  success: boolean;
  user?: User;
  session?: Session;
  error?: string;
  errorCode?: string;
}
```

### authService.signIn(data)
```typescript
interface SignInData {
  email: string;
  password: string;
}

interface SignInResult {
  success: boolean;
  user?: User;
  session?: Session;
  error?: string;
  errorCode?: string;
}
```

### authService.resetPasswordRequest(email, redirectTo?)
```typescript
// Returns
interface ResetResult {
  success: boolean;
  error?: string;
  errorCode?: string;
}
```

### authService.getErrorMessage(error, language)
```typescript
// Returns user-friendly error message string
```

---

## ✅ Verification Checklist

- [ ] Environment variables set
- [ ] Can signup with email/password
- [ ] Can login with email/password
- [ ] Password reset email received
- [ ] Phone OTP signup works
- [ ] Google OAuth works
- [ ] Protected routes redirect
- [ ] Error messages are clear
- [ ] Session persists
- [ ] Logout clears session
- [ ] Mobile responsive
- [ ] All forms validate input

---

## 🎯 Next Steps

1. **Test thoroughly** - Try all auth methods
2. **Set up email** - Configure password reset
3. **Configure OAuth** - Ensure Google login works
4. **Document your changes** - Keep notes
5. **Deploy** - To staging first

---

## 📞 Need Help?

Check these files:
- `AUTHENTICATION.md` - Detailed guide
- `SETUP_GUIDE.md` - Complete overview
- Source code with comments

---

**Last Updated**: January 16, 2026
**Version**: 2.0
