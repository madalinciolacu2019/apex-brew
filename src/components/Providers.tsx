'use client';

import React from 'react';
import { SoundProvider } from "@/context/SoundContext";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/context/AuthContext";
import { UIProvider } from "@/context/UIContext";
import { ActivityLogProvider } from "@/context/ActivityLogContext";
import CartDrawer from "@/components/CartDrawer";
import AuthGuard from "@/components/AuthGuard";
import BotEngine from "@/components/BotEngine";
import { BookingProvider } from "@/context/BookingContext";
import { EmailDispatchProvider } from "@/context/EmailDispatchContext";
import EmailDispatchModal from "@/components/EmailDispatchModal";
import { GlobalEventProvider } from "@/context/GlobalEventContext";
import { GlobalEffects } from "@/components/GlobalEffects";
import { DatabaseProvider } from "@/context/DatabaseContext";
import { PwaProvider } from "@/context/PwaContext";
import PwaManager from "@/components/PwaManager";
import { LanguageProvider } from "@/context/LanguageContext";
import { DriverLoyaltyProvider } from "@/context/DriverLoyaltyContext";
import { LocationProvider } from "@/context/LocationContext";
import DriverPassportModal from "@/components/DriverPassportModal";
import WalletPassModal from "@/components/WalletPassModal";
import VipWaitlistModal from "@/components/VipWaitlistModal";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <LocationProvider>
        <DriverLoyaltyProvider>
          <DatabaseProvider>
            <PwaProvider>
              <AuthProvider>
                <ActivityLogProvider>
                  <UIProvider>
                    <SoundProvider>
                      <BookingProvider>
                        <EmailDispatchProvider>
                          <CartProvider>
                            <CartDrawer />
                            <BotEngine />
                            <EmailDispatchModal />
                            <DriverPassportModal />
                            <WalletPassModal />
                            <VipWaitlistModal />
                            <GlobalEventProvider>
                              <GlobalEffects />
                              <PwaManager />
                              <AuthGuard>{children}</AuthGuard>
                            </GlobalEventProvider>
                          </CartProvider>
                        </EmailDispatchProvider>
                      </BookingProvider>
                    </SoundProvider>
                  </UIProvider>
                </ActivityLogProvider>
              </AuthProvider>
            </PwaProvider>
          </DatabaseProvider>
        </DriverLoyaltyProvider>
      </LocationProvider>
    </LanguageProvider>
  );
}
