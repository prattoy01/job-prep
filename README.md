# চাকরি প্রস্তুতি

বাংলাদেশের সরকারি ও ব্যাংক চাকরির বিনামূল্যের প্রস্তুতি অ্যাপ। `index.html` স্টুডেন্টদের, `admin.html` অ্যাডমিনের, `cloud.js` লগইন ও Supabase sync করে।

## সেটআপ
1. Supabase → SQL Editor-এ `supabase/setup.sql` পুরোটা Run করুন।
2. Authentication → Sign In / Providers → Email থেকে **Confirm email** বন্ধ করুন।
3. অ্যাপে নিজের অ্যাকাউন্ট খুলুন, তারপর SQL Editor-এ চালান:
   `update public.profiles set role = 'admin' where email = 'you@example.com';`
4. `/admin` পেজে গিয়ে **☁️ অনলাইনে প্রকাশ** চাপুন।
5. Vercel-এ এই repo import করে Deploy করুন।
