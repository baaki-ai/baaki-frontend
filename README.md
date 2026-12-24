# baaki-frontend

React web app for [Baaki](https://github.com/baaki-ai/baaki-backend/blob/main/docs/PRODUCT.md), an agent that helps freelancers follow up on overdue invoices.

## Run locally

You need Node 22.12 or newer.

1. Install the libraries:

   ```bash
   npm install
   ```

2. Start the website on [localhost:5173](http://localhost:5173):

   ```bash
   npm run dev
   ```

3. To sign in, start the pretend Firebase from the `baaki-backend` folder, and leave it running:

   ```bash
   npx -y firebase-tools@16 emulators:start --only auth --project demo-baaki
   ```

"Continue with Google" then opens a pretend Google window, where you can make up an account.

Before opening a pull request, run `npm run lint` and `npm run build`.
