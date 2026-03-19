# Play Store Deployment Guide

Your app is now configured as a Progressive Web App (PWA) and ready to be packaged for the Google Play Store using Trusted Web Activity (TWA).

## What's Been Set Up

- PWA manifest with app metadata and icons
- Service worker for offline functionality
- Meta tags for mobile optimization
- App icons (192x192 and 512x512)

## Next Steps to Publish on Play Store

### 1. Generate Android App Package

**Option A: Using Bubblewrap (Recommended)**

```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest https://your-deployed-url.com/manifest.json
bubblewrap build
```

**Option B: Using PWABuilder**

1. Visit https://www.pwabuilder.com/
2. Enter your deployed app URL
3. Click "Package for Stores"
4. Select "Android" and download the package

### 2. Deploy Your App

Before packaging, you need to deploy your app to a public HTTPS URL. Options include:
- Vercel
- Netlify
- Firebase Hosting
- Your own server

### 3. Google Play Console Setup

1. Create a Google Play Developer account ($25 one-time fee)
   - Visit https://play.google.com/console/signup

2. Create a new application in the Play Console

3. Complete the required information:
   - App name: Boys & Girls Club Manager
   - Default language
   - App or game classification
   - Privacy policy URL (required)

### 4. Prepare Store Listing

You'll need:
- App description (short and full)
- Screenshots (at least 2, up to 8)
- Feature graphic (1024x500)
- App icon (512x512) - already created
- Privacy policy URL
- Contact details

### 5. Upload and Submit

1. Upload the APK/AAB from Bubblewrap or PWABuilder
2. Complete content rating questionnaire
3. Set pricing (free or paid)
4. Select countries for distribution
5. Submit for review

## Important Requirements

- **HTTPS Required**: Your app must be hosted on HTTPS
- **Digital Asset Links**: Configure assetlinks.json for TWA verification
- **Privacy Policy**: Required for all apps
- **Target API Level**: Must meet Google Play requirements (currently API 34+)

## Testing Before Submission

1. Test the PWA in Chrome:
   - Open Chrome DevTools
   - Go to Application tab
   - Check "Manifest" and "Service Workers"

2. Use Lighthouse to audit:
   - Check PWA score
   - Ensure all PWA criteria are met

## Asset Links Configuration

When using Bubblewrap, it will generate the assetlinks.json file. You'll need to:
1. Place it at `/.well-known/assetlinks.json` on your server
2. Ensure it's accessible via HTTPS

## Additional Resources

- [Bubblewrap Documentation](https://github.com/GoogleChromeLabs/bubblewrap)
- [PWABuilder Documentation](https://docs.pwabuilder.com/)
- [Google Play Console Help](https://support.google.com/googleplay/android-developer)
- [TWA Documentation](https://developer.chrome.com/docs/android/trusted-web-activity/)
