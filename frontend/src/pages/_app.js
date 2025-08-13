// pages/_app.js
import React from 'react';
import { AppWrapper } from '../src/app';
import '../src/styles/globals.css';

function MyApp({ Component, pageProps }) {
  return (
    <AppWrapper>
      <Component {...pageProps} />
    </AppWrapper>
  );
}

export default MyApp;
