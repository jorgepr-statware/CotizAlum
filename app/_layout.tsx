import React from 'react';
import { Stack } from "expo-router";
import { QuoteProvider } from "../context/QuoteContext";

function AppLayout() {
  return <Stack />;
}

export default function RootLayout() {
  return (
    <QuoteProvider>
      <AppLayout />
    </QuoteProvider>
  );
}
