// pages/_document.js
import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta name="description" content="Student Dropout Prediction System - AI-powered early warning system" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/logo.png" />
        <meta name="theme-color" content="#1976d2" />
      </Head>
      <body>
        <Main />
        <NextScript />
        <div id="modal-root"></div>
        <div id="toast-root"></div>
      </body>
    </Html>
  );
}
