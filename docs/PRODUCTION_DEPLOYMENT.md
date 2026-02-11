# PIVT Production Deployment Guide

## Overview

This guide covers deploying PIVT to production with all enterprise features enabled.

## Prerequisites

- GitHub repository access
- Supabase account (free tier works for pilots)
- Sentry account (free tier available)
- Domain name (optional, for custom domain)

---

## Step 1: Enable GitHub Pages

1. Go to your repository: https://github.com/Oxford22/pivt-flow
2. Navigate to **Settings** → **Pages**
3. Under "Source", select **Deploy from a branch**
4. Select **gh-pages** branch and **/ (root)** folder
5. Click **Save**
6. Wait 2-3 minutes for deployment

Your site will be available at: `https://oxford22.github.io/pivt-flow/`

---

## Step 2: Set Up Supabase

### 2.1 Create Project

1. Go to [Supabase Dashboard](https://app.supabase.com)
2. Click **New Project**
3. Enter project details:
   - Name: `pivt-production`
   - Database Password: (generate a strong password)
   - Region: Choose closest to your users
4. Click **Create new project**

### 2.2 Get API Keys

1. Go to **Settings** → **API**
2. Copy these values:
   - **Project URL**: `https://xxxxx.supabase.co`
   - **anon public key**: `eyJhbGciOiJIUzI1NiIs...`

### 2.3 Run Database Migrations

Option A: Using Supabase CLI
```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref YOUR_PROJECT_REF

# Push migrations
supabase db push
```

Option B: Using SQL Editor
1. Go to **SQL Editor** in Supabase Dashboard
2. Copy contents of each migration file in `supabase/migrations/`
3. Run them in order (by timestamp)

### 2.4 Configure Storage

1. Go to **Storage** in Supabase Dashboard
2. Create a bucket named `documents`
3. Set bucket to **Private**
4. Add RLS policies for authenticated access

### 2.5 Enable Authentication

1. Go to **Authentication** → **Providers**
2. Enable desired providers:
   - **Email** (enabled by default)
   - **Google** (requires OAuth credentials)
   - **GitHub** (requires OAuth app)
   - **Azure AD** (for enterprise SSO)

---

## Step 3: Set Up Sentry

### 3.1 Create Project

1. Go to [Sentry.io](https://sentry.io)
2. Create new project → Select **React**
3. Copy the DSN: `https://xxx@xxx.ingest.sentry.io/xxx`

### 3.2 Configure Alerts

1. Go to **Alerts** → **Create Alert Rule**
2. Set up alerts for:
   - Error rate spikes
   - New issues
   - Performance degradation

---

## Step 4: Configure Environment Variables

### For Local Development

Create `.env.local`:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_SENTRY_DSN=https://your-sentry-dsn
VITE_APP_ENV=development
```

### For GitHub Actions (CI/CD)

Add these secrets in **Settings** → **Secrets and variables** → **Actions**:

| Secret Name | Description |
|-------------|-------------|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key |
| `VITE_SENTRY_DSN` | Sentry DSN |
| `SUPABASE_PROJECT_REF` | Supabase project reference ID |
| `SUPABASE_ACCESS_TOKEN` | Supabase access token (for migrations) |

---

## Step 5: Set Up CI/CD Workflows

The workflow files are in `docs/github-workflows/`. To enable them:

1. Create `.github/workflows/` directory in your repo
2. Copy the workflow files:
   - `ci-cd.yml` - Build and deploy pipeline
   - `db-migrations.yml` - Database migration automation
3. Commit and push

**Note:** You need repository admin access to add workflow files.

---

## Step 6: Custom Domain (Optional)

### Using GitHub Pages

1. Go to **Settings** → **Pages**
2. Under "Custom domain", enter your domain (e.g., `app.pivt.io`)
3. Add DNS records:
   - CNAME: `app` → `oxford22.github.io`
   - Or A records pointing to GitHub Pages IPs

### Using Vercel/Netlify

For better performance and features:

1. Connect your GitHub repo to Vercel/Netlify
2. Set environment variables in the dashboard
3. Configure custom domain in their settings

---

## Step 7: Post-Deployment Checklist

### Security
- [ ] Enable Row Level Security (RLS) on all tables
- [ ] Configure CORS in Supabase
- [ ] Set up rate limiting
- [ ] Enable 2FA for admin accounts

### Monitoring
- [ ] Verify Sentry is receiving events
- [ ] Set up uptime monitoring (e.g., UptimeRobot)
- [ ] Configure performance alerts

### Testing
- [ ] Test authentication flow
- [ ] Test stakeholder portal
- [ ] Test payment workflow
- [ ] Test reconciliation import
- [ ] Run scale test with 500+ stakeholders

### Documentation
- [ ] Update API documentation
- [ ] Create user guide
- [ ] Document admin procedures

---

## Troubleshooting

### Build Fails
```bash
# Clear cache and rebuild
rm -rf node_modules dist
npm install
npm run build
```

### Supabase Connection Issues
- Verify URL and key are correct
- Check if project is paused (free tier)
- Verify RLS policies allow access

### Authentication Not Working
- Check OAuth redirect URLs
- Verify provider is enabled
- Check browser console for errors

### Sentry Not Receiving Events
- Verify DSN is correct
- Check if demo mode is disabled
- Look for errors in browser console

---

## Support

For issues or questions:
- GitHub Issues: https://github.com/Oxford22/pivt-flow/issues
- Documentation: https://github.com/Oxford22/pivt-flow/docs

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        PIVT Frontend                         │
│                    (React + TypeScript)                      │
│                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │ Command  │  │  Scale   │  │  Portal  │  │   Auth   │    │
│  │  Center  │  │   Test   │  │          │  │          │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Supabase Backend                        │
│                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │ PostgreSQL│  │   Auth   │  │ Storage  │  │  Edge    │    │
│  │ Database │  │          │  │          │  │ Functions│    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                       Monitoring                             │
│                                                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                  │
│  │  Sentry  │  │ Supabase │  │  GitHub  │                  │
│  │  Errors  │  │  Metrics │  │ Actions  │                  │
│  └──────────┘  └──────────┘  └──────────┘                  │
└─────────────────────────────────────────────────────────────┘
```

---

**PIVT is now production-ready!** 🚀
