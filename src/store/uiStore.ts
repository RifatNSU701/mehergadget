"use client";

import { create } from "zustand";

export type MobileTab = "home" | "categories" | "search" | "cart" | "whatsapp";

interface UIState {
  isMobileMenuOpen: boolean;
  isMobileSearchOpen: boolean;
  isCartDrawerOpen: boolean;
  activeMobileTab: MobileTab;
  openMobileMenu: () => void;
  closeMobileMenu: () => void;
  toggleMobileMenu: () => void;
  openMobileSearch: () => void;
  closeMobileSearch: () => void;
  toggleMobileSearch: () => void;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  toggleCartDrawer: () => void;
  setActiveMobileTab: (tab: MobileTab) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isMobileMenuOpen: false,
  isMobileSearchOpen: false,
  isCartDrawerOpen: false,
  activeMobileTab: "home",
  openMobileMenu: () =>
    set({
      isMobileMenuOpen: true,
      isMobileSearchOpen: false,
      isCartDrawerOpen: false,
      activeMobileTab: "categories",
    }),
  closeMobileMenu: () =>
    set({ isMobileMenuOpen: false, activeMobileTab: "home" }),
  toggleMobileMenu: () =>
    set((state) => ({
      isMobileMenuOpen: !state.isMobileMenuOpen,
      isMobileSearchOpen: false,
      isCartDrawerOpen: false,
      activeMobileTab: !state.isMobileMenuOpen ? "categories" : "home",
    })),
  openMobileSearch: () =>
    set({
      isMobileSearchOpen: true,
      isMobileMenuOpen: false,
      isCartDrawerOpen: false,
      activeMobileTab: "search",
    }),
  closeMobileSearch: () =>
    set({ isMobileSearchOpen: false, activeMobileTab: "home" }),
  toggleMobileSearch: () =>
    set((state) => ({
      isMobileSearchOpen: !state.isMobileSearchOpen,
      isMobileMenuOpen: false,
      isCartDrawerOpen: false,
      activeMobileTab: !state.isMobileSearchOpen ? "search" : "home",
    })),
  openCartDrawer: () =>
    set({
      isCartDrawerOpen: true,
      isMobileMenuOpen: false,
      isMobileSearchOpen: false,
      activeMobileTab: "cart",
    }),
  closeCartDrawer: () =>
    set({ isCartDrawerOpen: false, activeMobileTab: "home" }),
  toggleCartDrawer: () =>
    set((state) => ({
      isCartDrawerOpen: !state.isCartDrawerOpen,
      isMobileMenuOpen: false,
      isMobileSearchOpen: false,
      activeMobileTab: !state.isCartDrawerOpen ? "cart" : "home",
    })),
  setActiveMobileTab: (tab) => set({ activeMobileTab: tab }),
}));
