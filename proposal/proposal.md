## Title
-- One sentence description – “Receipt scanner on Google Cloud (Ship it with auth + live URL)”, “Game Master for Werewolf (Generation as the point)”, “Private CSE tutor installed on ieng6 (Run it fully on your laptop)”. The description should make it obvious which of the above options you've chosen.
- Choosing the receipt scanner and deploying it live + authentication and user facing.
- - (A) all implemented - can be seen in the api/extract page as it included supabase.
- - Final - Implemented
  
## Past project reference 
– Indicate which assignment + student's past project is the base, if any. With permission from the other partner, partners can extend the past project submission from a group. Include a github link (if a truly new project, make a stub github repository and link that).
- I will use the receipt scanner project since its already a web app.
- - (A) Still used but modified further.
- - Final - Implemented


## Planned technologies 
– What frameworks, platforms, etc do you plan to use? It's fine to give multiple options for a category.
- I plan to use Supabase for the authentication.
- - (A) used for authetication, seen in api/extract & lib/supabaseClient -> url + anon key
- - Final - Implemented

## First deliverable 
– What is the first thing you will build? Focus on a single user story/workflow, or as small a set of them as you can. What will force you to look at all the parts of your application in at least some way?
- I will plan on building a login session for auth and get that working for the user.
- - (A) implemented -> can be seen in app/login
- - Final - Implemented


## Rough architecture for first deliverable 
– What components and data will be involved? A component is often best described like a function call – what inputs does each component take, what output does it produce, what effects does it have? Data could be the database shape or an application-specific kind of data (like the ReceiptUpdate type or the representation of git commands for gitbot). Don't talk about individual Python helper functions, but try to explain your system in terms of 5-10 major components.
- User login information will be involved. Will need database incorporation to hold user info.
- (A) database call implemented - app/pages.tsx - in loadReceipts()
- - Final - Implemented all

## After first deliverable goals 
– What else do you want to support after the first deliverable? Make this be a clear bulleted list of features that we could clearly identify in a final submission: we may add to, subtract from, and hold you accountable for completing things in the list.
- User login and probably a user spending dashboard summary.
- - (A) Dashboard summary implemented - in app/dashboard
- - Final - Implemented - category breakdown Implemented
