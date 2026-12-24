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

3. To sign in, start the pretend Firebase and the backend, as the [backend README](https://github.com/baaki-ai/baaki-backend#run-locally) explains.

"Continue with Google" opens a pretend Google window, where you can make up an account.

Before opening a pull request, run `npm run lint`, `npm run build` and `npm test`.

`npm test` clicks through the website in Chrome. It starts the pretend Firebase if it isn't running, and uses a pretend backend.
