# How to install from Github
```bash
# Clone the github repo in your computer
git clone 'URL'

# Install the dependencies 
npm install

# Add your API key, supabase url, supabase anon key in your .env.local file (keep private by adding the file to .gitignore)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
OPENAI_API_KEY=

# next run the project
npm run dev

# now you have the project working locally
# in order to deploy it first check the build process
npm run build

# Then you can modify the project as you see fit and can later deploy to public if wanted
```

# How to use the Receipt scanner app
```bash
# First go to the URL
https://receipt-scanner-live-7r1z3sli0.vercel.app/login

# Sign up using a preferred email and password of your choice
email...
password...

# You will be shown the dashboard where all past summaries show
# From there you can upload a receipt or logout
# After going to the receipt upload page, you can choose single mode or batch mode for the upload
```