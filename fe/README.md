This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

For Google login, set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in `.env.local` to the Web OAuth 2.0 client ID configured in Google Cloud. Use the same client ID for the backend `GOOGLE_CLIENT_ID`.

For images built by GitHub Actions, set the repository Actions variable
`NEXT_PUBLIC_GOOGLE_CLIENT_ID` (an Actions secret with the same name is also
accepted). The publish workflow passes it as a Docker build argument. Set
`NEXT_PUBLIC_API_URL` as a repository variable if you need a different API URL;
it defaults to `https://khainq.id.vn/api/v1`.

After changing these values, rebuild and push the frontend image through Actions,
then pull the new image and recreate the frontend container on production.
Runtime Compose `environment` values cannot change an already built frontend.
The backend reads `GOOGLE_CLIENT_ID` from `be/.env` through Compose `env_file`;
its value must match the frontend Client ID.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
