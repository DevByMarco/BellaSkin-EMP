import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AuthModal } from '@/components/auth/AuthModal';
import { EditProfileModal } from '@/components/auth/EditProfileModal';
import { BellaBotWidget } from '@/components/chatbot/BellaBotWidget';
import { ScrollProgressAndBackdrop } from '@/components/common/ScrollProgressAndBackdrop';
import { Snowfall } from '@/components/common/Snowfall';
import { Footer } from '@/components/layout/Footer';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { Navbar } from '@/components/layout/Navbar';

export function StoreLayout() {
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  return (
    <>
      <ScrollProgressAndBackdrop />
      <Snowfall />
      <Navbar onOpenEditProfile={() => setEditProfileOpen(true)} />
      <main>
        <Outlet />
      </main>
      <Footer />
      <MobileBottomNav onOpenEditProfile={() => setEditProfileOpen(true)} />
      <BellaBotWidget />
      <AuthModal />
      <EditProfileModal open={editProfileOpen} onClose={() => setEditProfileOpen(false)} />
    </>
  );
}
