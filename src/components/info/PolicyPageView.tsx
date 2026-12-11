"use client";

import React from "react";
import Link from "next/link";
import {
  ChevronRight,
  Clock,
  FileText,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { formatBDT, toBengaliDigits } from "@/lib/i18n";
import type { StoreSettings } from "@/types/store";

export type InfoTopic =
  | "about"
  | "orderPolicy"
  | "returnWarranty"
  | "deliveryInfo"
  | "privacyPolicy";

interface PolicySection {
  headingEn: string;
  headingBn: string;
  paragraphsEn: string[];
  paragraphsBn: string[];
  bulletsEn?: string[];
  bulletsBn?: string[];
}

interface PolicyContent {
  badgeEn: string;
  badgeBn: string;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  sections: PolicySection[];
}

interface PolicyPageViewProps {
  topic: InfoTopic;
  storeSettings: StoreSettings;
}

const RELATED_POLICY_LINKS: Array<{
  topic: InfoTopic;
  href: string;
  labelEn: string;
  labelBn: string;
}> = [
  {
    topic: "about",
    href: "/about",
    labelEn: "About MeherGadget",
    labelBn: "মেহেরগ্যাজেট সম্পর্কে",
  },
  {
    topic: "orderPolicy",
    href: "/order-policy",
    labelEn: "Order Policy",
    labelBn: "অর্ডার নীতিমালা",
  },
  {
    topic: "returnWarranty",
    href: "/return-warranty",
    labelEn: "Return & Warranty Policy",
    labelBn: "রিটার্ন ও ওয়ারেন্টি নীতিমালা",
  },
  {
    topic: "deliveryInfo",
    href: "/delivery-info",
    labelEn: "COD & Delivery Info",
    labelBn: "ক্যাশ অন ডেলিভারি ও ডেলিভারি তথ্য",
  },
  {
    topic: "privacyPolicy",
    href: "/privacy-policy",
    labelEn: "Privacy Policy",
    labelBn: "গোপনীয়তা নীতিমালা",
  },
];

function buildPolicyContent(
  topic: InfoTopic,
  settings: StoreSettings
): PolicyContent {
  const dhakaFeeEn = formatBDT(settings.dhaka_delivery_fee, "en");
  const dhakaFeeBn = formatBDT(settings.dhaka_delivery_fee, "bn");
  const nationwideFeeEn = formatBDT(settings.nationwide_delivery_fee, "en");
  const nationwideFeeBn = formatBDT(settings.nationwide_delivery_fee, "bn");
  const bkashDisplayBn = toBengaliDigits(settings.bkash_number);
  const nagadDisplayBn = toBengaliDigits(settings.nagad_number);

  switch (topic) {
    case "about":
      return {
        badgeEn: "Dhaka Flagship & Nationwide Store",
        badgeBn: "ঢাকা ফ্ল্যাগশিপ শোরুম ও অনলাইন স্টোর",
        titleEn: "About MeherGadget",
        titleBn: "মেহেরগ্যাজেট সম্পর্কে",
        subtitleEn:
          "Bangladesh's high-trust retail destination for 100% authentic smartphones, tablets, smartwatches, original audio gear, and verified pre-owned devices.",
        subtitleBn:
          "বাংলাদেশে শতভাগ আসল স্মার্টফোন, ট্যাবলেট, স্মার্টওয়াচ, অরিজিনাল অডিও গ্যাজেট এবং পরীক্ষিত প্রি-ওনড ডিভাইসের বিশ্বস্ত ঠিকানা।",
        sections: [
          {
            headingEn: "100% Genuine Hardware Guarantee",
            headingBn: "শতভাগ আসল পণ্যের নিশ্চয়তা",
            paragraphsEn: [
              "Every sealed brand-new device and accessory sold by MeherGadget is sourced from authorized distributors and trusted international channels. We never sell refurbished units disguised as brand new, copy adapters, or unverified accessories.",
            ],
            paragraphsBn: [
              "মেহেরগ্যাজেটে বিক্রিত প্রতিটি সিলড ব্র্যান্ড-নিউ ডিভাইস ও এক্সেসরিজ অনুমোদিত ডিস্ট্রিবিউটর এবং নির্ভরযোগ্য আন্তর্জাতিক চ্যানেল থেকে সংগৃহীত। আমরা কখনোই রিফার্বিশড পণ্যকে নতুন বলে বিক্রি করি না।",
            ],
            bulletsEn: [
              "IMEI / serial verification prior to dispatch",
              "Multi-point diagnostic check on every pre-owned flagship",
              "Transparent BDT pricing with clear official or shop warranty labels",
            ],
            bulletsBn: [
              "ডিসপ্যাচের আগে আইএমইআই (IMEI) ও সিরিয়াল নম্বর যাচাই",
              "প্রতিটি প্রি-ওনড ফ্ল্যাগশিপ ফোনের সম্পূর্ণ ডায়াগনস্টিক পরীক্ষা",
              "অফিসিয়াল বা শপ ওয়ারেন্টি উল্লেখসহ স্বচ্ছ মূল্য তালিকা",
            ],
          },
          {
            headingEn: "Dhanmondi Flagship Showroom",
            headingBn: "ধানমন্ডি ফ্ল্যাগশিপ শোরুম",
            paragraphsEn: [
              `Visit us in person at ${settings.showroom_address_en} to inspect devices hands-on, verify IMEI numbers, or pick up your online order directly.`,
            ],
            paragraphsBn: [
              `সরাসরি পণ্য দেখে যাচাই করতে বা অনলাইন অর্ডার পিকআপ করতে চলে আসুন আমাদের শোরুমে: ${settings.showroom_address_bn}।`,
            ],
            bulletsEn: [
              "Open daily from 10:00 AM to 8:30 PM",
              "Dedicated after-sales & warranty service desk",
              "Hands-on check before making payment at showroom pickup",
            ],
            bulletsBn: [
              "প্রতিদিন সকাল ১০:০০টা থেকে রাত ৮:৩০টা পর্যন্ত খোলা",
              "ডেডিকেটেড আফটার-সেলস ও ওয়ারেন্টি সার্ভিস ডেস্ক",
              "শোরুম থেকে পিকআপে হাতে দেখে মূল্য পরিশোধের সুবিধা",
            ],
          },
          {
            headingEn: "Reliable After-Sales Support",
            headingBn: "নির্ভরযোগ্য বিক্রয়োত্তর সেবা",
            paragraphsEn: [
              "Our commitment continues long after delivery. Whether you need software setup help, warranty guidance, or replacement inspection, our support team is available via hotline and WhatsApp.",
            ],
            paragraphsBn: [
              "পণ্য ডেলিভারির পরও আমাদের দায়িত্ব শেষ হয় না। সেটআপ সহায়তা, ওয়ারেন্টি গাইডেন্স বা রিপ্লেসমেন্ট সংক্রান্ত যেকোনো প্রয়োজনে আমাদের হটলাইন ও হোয়াটসঅ্যাপ টিম সর্বদা পাশে আছে।",
            ],
          },
        ],
      };

    case "orderPolicy":
      return {
        badgeEn: "Transparent Ordering Terms",
        badgeBn: "স্বচ্ছ অর্ডার ও যাচাইকরণ নীতিমালা",
        titleEn: "Order Policy",
        titleBn: "অর্ডার নীতিমালা",
        subtitleEn:
          "Clear guidelines covering Cash on Delivery confirmation, manual bKash/Nagad advance verification, and order modifications or cancellations.",
        subtitleBn:
          "ক্যাশ অন ডেলিভারি কনফার্মেশন, ম্যানুয়াল বিকাশ/নগদ অগ্রিম যাচাইকরণ এবং অর্ডার পরিবর্তন বা বাতিলের স্পষ্ট নিয়মাবলি।",
        sections: [
          {
            headingEn: "Confirmation Desk Verification",
            headingBn: "কনফার্মেশন ডেস্ক থেকে কল ও যাচাইকরণ",
            paragraphsEn: [
              "No login is required to place an order on MeherGadget. After submitting checkout, our confirmation desk calls your 11-digit Bangladeshi mobile number to verify the shipping address, selected RAM/Storage variant, and delivery schedule before courier handover.",
            ],
            paragraphsBn: [
              "মেহেরগ্যাজেটে অর্ডার করতে লগইন বাধ্যতামূলক নয়। চেকআউট সম্পন্ন করার পর কুরিয়ারে পাঠানোর আগে আমাদের কনফার্মেশন ডেস্ক থেকে আপনার ১১ সংখ্যার মোবাইল নম্বরে কল করে ঠিকানা ও ভ্যারিয়েন্ট নিশ্চিত করা হয়।",
            ],
          },
          {
            headingEn: "Manual bKash & Nagad Advance Verification",
            headingBn: "ম্যানুয়াল বিকাশ ও নগদ অগ্রিম যাচাইকরণ",
            paragraphsEn: [
              `When selecting manual advance payment, please send only to our official store numbers — bKash (${settings.bkash_account_type}): ${settings.bkash_number} or Nagad (${settings.nagad_account_type}): ${settings.nagad_number} — and submit your exact Sender Number and Transaction ID (TrxID) at checkout.`,
              "Orders with manual advance payments remain in 'Pending Verification' until our accounts team matches your TrxID against incoming wallet statements.",
            ],
            paragraphsBn: [
              `অগ্রিম পেমেন্ট করতে চাইলে শুধুমাত্র আমাদের নির্ধারিত নম্বরে পাঠান — বিকাশ (${settings.bkash_account_type}): ${bkashDisplayBn} অথবা নগদ (${settings.nagad_account_type}): ${nagadDisplayBn} — এবং চেকআউটে আপনার প্রেরক নম্বর ও সঠিক ট্রানজেকশন আইডি (TrxID) লিখুন।`,
              "আমাদের টিম স্টেটমেন্টের সাথে আপনার TrxID মিলিয়ে দেখার পর পেমেন্ট 'যাচাইকৃত' হিসেবে হালনাগাদ করা হয়।",
            ],
          },
          {
            headingEn: "Order Cancellation & Anti-Fraud Policy",
            headingBn: "অর্ডার বাতিল ও ভুয়া অর্ডার প্রতিরোধ নীতি",
            paragraphsEn: [
              "You may request cancellation or variant changes anytime before courier dispatch by calling our hotline with your Order ID. Cancelled orders automatically release reserved stock.",
              "Repeated fake or unreachable COD bookings may lead to automatic account/mobile restriction to protect genuine customers and fast dispatch slots.",
            ],
            paragraphsBn: [
              "কুরিয়ারে পাঠানোর আগে যেকোনো সময় আপনার অর্ডার আইডি জানিয়ে হটলাইনে কল করে অর্ডার বাতিল বা ভ্যারিয়েন্ট পরিবর্তন করতে পারবেন।",
              "বারবার ভুয়া অর্ডার বা কল রিসিভ না করে পার্সেল ফেরত পাঠালে প্রকৃত গ্রাহকদের দ্রুত সেবা নিশ্চিত করতে সংশ্লিষ্ট নম্বরটি সীমাবদ্ধ করা হতে পারে।",
            ],
          },
        ],
      };

    case "returnWarranty":
      return {
        badgeEn: "Hardware & Replacement Protection",
        badgeBn: "ওয়ারেন্টি ও রিপ্লেসমেন্ট সুরক্ষা",
        titleEn: "Return & Warranty Policy",
        titleBn: "রিটার্ন ও ওয়ারেন্টি নীতিমালা",
        subtitleEn:
          "How Official vs. Unofficial (Global) warranties work, our 7-day replacement window, and open-box parcel inspection rules.",
        subtitleBn:
          "অফিসিয়াল ও আনঅফিসিয়াল (গ্লোবাল) ওয়ারেন্টি সুবিধা, ৭ দিনের রিপ্লেসমেন্ট শর্তাবলি এবং ওপেন-বক্স পার্সেল যাচাইয়ের নিয়ম।",
        sections: [
          {
            headingEn: "Official vs. Unofficial (Global) Warranty",
            headingBn: "অফিসিয়াল ও আনঅফিসিয়াল (গ্লোবাল) ওয়ারেন্টি",
            paragraphsEn: [
              "Every product page clearly displays whether an item carries an Official Brand Warranty or MeherGadget Shop / Global Warranty.",
            ],
            paragraphsBn: [
              "প্রতিটি পণ্যের পেজে স্পষ্টভাবে উল্লেখ থাকে ডিভাইসটি অফিসিয়াল ব্র্যান্ড ওয়ারেন্টি নাকি মেহেরগ্যাজেট শপ / গ্লোবাল ওয়ারেন্টির অন্তর্ভুক্ত।",
            ],
            bulletsEn: [
              "Official Warranty: Claimable directly at authorized brand service centers across Bangladesh per manufacturer terms.",
              "Unofficial / Global Shop Warranty: Backed by MeherGadget's 10-Day Hardware Replacement Guarantee (manufacturing defects) plus 1-Year Free Software & Service Support.",
              "Pre-Owned Devices: Include a 7-Day Check & Replacement Warranty covering hardware faults.",
            ],
            bulletsBn: [
              "অফিসিয়াল ওয়ারেন্টি: নির্মাতার শর্তানুযায়ী বাংলাদেশের অনুমোদিত ব্র্যান্ড সার্ভিস সেন্টারে সরাসরি সেবা পাওয়া যায়।",
              "আনঅফিসিয়াল / গ্লোবাল শপ ওয়ারেন্টি: মেহেরগ্যাজেটের পক্ষ থেকে ১০ দিনের হার্ডওয়্যার রিপ্লেসমেন্ট (উৎপাদনজনিত ত্রুটিতে) এবং ১ বছরের ফ্রি সার্ভিস ওয়ারেন্টি।",
              "প্রি-ওনড ডিভাইস: হার্ডওয়্যার ত্রুটির জন্য ৭ দিনের চেক ও রিপ্লেসমেন্ট সুবিধা।",
            ],
          },
          {
            headingEn: "7-Day Replacement Criteria",
            headingBn: "৭ দিনের রিপ্লেসমেন্ট শর্তাবলি",
            paragraphsEn: [
              "Eligible hardware defects must be reported within 7 days of delivery. Returned units must be free from physical impact, liquid damage, unauthorized repair, iCloud/Google lock, and must include the original box, accessories, and MeherGadget invoice.",
            ],
            paragraphsBn: [
              "ডেলিভারির ৭ দিনের মধ্যে উৎপাদনজনিত হার্ডওয়্যার ত্রুটি জানালে রিপ্লেসমেন্ট প্রযোজ্য হবে। এক্ষেত্রে ডিভাইসে কোনো ফিজিক্যাল ড্যামেজ, পানির ক্ষতি, বা বাইরের সার্ভিসিং থাকা যাবে না এবং মূল বক্স, এক্সেসরিজ ও ইনভয়েস থাকতে হবে।",
            ],
          },
          {
            headingEn: "Open-Box Delivery Inspection",
            headingBn: "ডেলিভারির সময় ওপেন-বক্স যাচাই",
            paragraphsEn: [
              "For non-sealed items, accessories, and pre-owned phones, you can verify physical condition and model variant in front of the delivery rider before paying due COD balance. For factory-sealed flagship phones, box seal breaking requires full invoice settlement first.",
            ],
            paragraphsBn: [
              "প্রি-ওনড ফোন ও এক্সেসরিজ ডেলিভারি রাইডারের সামনে খুলে দেখে মূল্য পরিশোধ করতে পারবেন। ফ্যাক্টরি-সিলড ফ্ল্যাগশিপ ফোনের সিল খোলার আগে সম্পূর্ণ মূল্য পরিশোধ করতে হবে এবং আনবক্সিংয়ের সময় একটি একটানা ভিডিও ধারণ করার অনুরোধ করা হচ্ছে।",
            ],
          },
        ],
      };

    case "deliveryInfo":
      return {
        badgeEn: "Steadfast & Pathao Nationwide Logistics",
        badgeBn: "স্টেডফাস্ট ও পাঠাও সারা দেশে ডেলিভারি",
        titleEn: "COD & Delivery Info",
        titleBn: "ক্যাশ অন ডেলিভারি ও ডেলিভারি তথ্য",
        subtitleEn:
          "Flat nationwide shipping rates, estimated Dhaka same-day/24-hour dispatch times, and Cash on Delivery guidelines across all 64 districts.",
        subtitleBn:
          "ঢাকা ও ঢাকার বাইরের নির্ধারিত ডেলিভারি চার্জ, ডেলিভারি সময়সীমা এবং দেশের ৬৪ জেলায় ক্যাশ অন ডেলিভারি সুবিধা।",
        sections: [
          {
            headingEn: "Delivery Charges & Estimated Timelines",
            headingBn: "ডেলিভারি চার্জ ও সম্ভাব্য সময়",
            paragraphsEn: [
              "We partner with trusted nationwide couriers including Steadfast and Pathao alongside our dedicated Dhaka rider team.",
            ],
            paragraphsBn: [
              "ঢাকায় আমাদের নিজস্ব রাইডার টিম এবং ঢাকার বাইরে স্টেডফাস্ট ও পাঠাও কুরিয়ারের মাধ্যমে নিরাপদে পণ্য পাঠানো হয়।",
            ],
            bulletsEn: [
              `Inside Dhaka Metro: Flat ${dhakaFeeEn} — Same-day or within 24 hours delivery for confirmed orders.`,
              `Outside Dhaka (All 64 Districts): Flat ${nationwideFeeEn} — 24 to 72 hours courier delivery.`,
              "Showroom Pickup (Dhanmondi): Free pickup after confirmation call.",
            ],
            bulletsBn: [
              `ঢাকা মেট্রোর ভেতরে: নির্ধারিত ${dhakaFeeBn} — নিশ্চিতকৃত অর্ডারে সেইম-ডে বা ২৪ ঘণ্টার মধ্যে ডেলিভারি।`,
              `ঢাকার বাইরে (৬৪ জেলা): নির্ধারিত ${nationwideFeeBn} — ২৪ থেকে ৭২ ঘণ্টার মধ্যে কুরিয়ার ডেলিভারি।`,
              "শোরুম পিকআপ (ধানমন্ডি): কনফার্মেশন কলের পর ফ্রি পিকআপ।",
            ],
          },
          {
            headingEn: "Cash on Delivery (COD) Guidelines",
            headingBn: "ক্যাশ অন ডেলিভারি (COD) নিয়মাবলি",
            paragraphsEn: [
              "You can select Cash on Delivery directly at checkout without logging in. For high-value flagship smartphones shipped outside Dhaka, our confirmation desk may optionally request a small courier security advance via bKash or Nagad.",
            ],
            paragraphsBn: [
              "লগইন ছাড়াই চেকআউটে ক্যাশ অন ডেলিভারি নির্বাচন করতে পারবেন। ঢাকার বাইরে উচ্চমূল্যের ফ্ল্যাগশিপ স্মার্টফোনের ক্ষেত্রে কনফার্মেশন ডেস্ক থেকে কুরিয়ার নিরাপত্তা বাবদ সামান্য অগ্রিম চাওয়া হতে পারে।",
            ],
          },
        ],
      };

    case "privacyPolicy":
      return {
        badgeEn: "Customer Data & Account Protection",
        badgeBn: "গ্রাহক তথ্য ও গোপনীয়তা সুরক্ষা",
        titleEn: "Privacy Policy",
        titleBn: "গোপনীয়তা নীতিমালা",
        subtitleEn:
          "How MeherGadget handles your name, mobile number, delivery address, guest checkout records, and optional customer accounts.",
        subtitleBn:
          "মেহেরগ্যাজেটে আপনার নাম, মোবাইল নম্বর, ডেলিভারি ঠিকানা, অতিথি চেকআউট এবং গ্রাহক অ্যাকাউন্টের তথ্য কীভাবে সংরক্ষণ ও সুরক্ষিত রাখা হয়।",
        sections: [
          {
            headingEn: "Guest Checkout & Order Data",
            headingBn: "গেস্ট চেকআউট ও অর্ডার তথ্য",
            paragraphsEn: [
              "When ordering as a guest, we collect only your Name, Bangladeshi Mobile Number, Delivery Zone, and Shipping Address to dispatch your order and enable order tracking.",
              "Public order records are strictly protected by database Row-Level Security. Looking up an order on /track-order always requires BOTH your exact Order ID and your matching 11-digit mobile number.",
            ],
            paragraphsBn: [
              "অতিথি হিসেবে অর্ডার করার সময় কেবল ডেলিভারি ও অর্ডার ট্র্যাকিংয়ের জন্য আপনার নাম, মোবাইল নম্বর এবং ঠিকানা সংগ্রহ করা হয়।",
              "আমাদের ডাটাবেস রো-লেভেল সিকিউরিটি (RLS) দ্বারা সুরক্ষিত। /track-order পেজে অর্ডার দেখতে হলে অবশ্যই অর্ডার আইডি ও সঠিক ১১ সংখ্যার মোবাইল নম্বর উভয়ই মিলতে হবে।",
            ],
          },
          {
            headingEn: "Optional Customer Accounts & Email Verification",
            headingBn: "ঐচ্ছিক গ্রাহক অ্যাকাউন্ট ও ইমেইল যাচাইকরণ",
            paragraphsEn: [
              "Creating a MeherGadget account is completely optional. If you choose to register or activate an account, we require a verified real email address so only you can access order history, saved addresses, and synced cart items or reset your password securely.",
              "We never sell, rent, or share customer phone numbers or email addresses with third-party marketers.",
            ],
            paragraphsBn: [
              "মেহেরগ্যাজেট অ্যাকাউন্ট তৈরি সম্পূর্ণ ঐচ্ছিক। অ্যাকাউন্ট খুললে বা সক্রিয় করলে ইমেইল ভেরিফিকেশন সম্পন্ন করা হয়, যাতে কেবল আপনিই অর্ডারের ইতিহাস, ঠিকানা ও সিঙ্ক করা কার্ট দেখতে বা পাসওয়ার্ড রিসেট করতে পারেন।",
              "আমরা কখনোই গ্রাহকের মোবাইল নম্বর বা ইমেইল ঠিকানা কোনো তৃতীয় পক্ষের কাছে বিক্রি বা শেয়ার করি না।",
            ],
          },
        ],
      };
  }
}

export function PolicyPageView({ topic, storeSettings }: PolicyPageViewProps) {
  const { lang, t } = useLanguage();
  const content = buildPolicyContent(topic, storeSettings);

  const hotlineDisplay =
    lang === "bn"
      ? toBengaliDigits(storeSettings.hotline)
      : storeSettings.hotline;
  const hotlineHref = `tel:+88${storeSettings.hotline.replace(/\D/g, "")}`;
  const whatsappUrl = `https://wa.me/${storeSettings.whatsapp_number.replace(/\D/g, "")}`;
  const showroomAddress =
    lang === "bn"
      ? storeSettings.showroom_address_bn
      : storeSettings.showroom_address_en;

  const TopicIcon =
    topic === "about"
      ? Store
      : topic === "orderPolicy"
        ? FileText
        : topic === "returnWarranty"
          ? ShieldCheck
          : topic === "deliveryInfo"
            ? Truck
            : Lock;

  return (
    <div className="mx-auto max-w-7xl px-3.5 py-6 sm:px-6 sm:py-9 space-y-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-[#6B655E]"
      >
        <Link href="/" className="hover:text-[#C2592B]">
          {t.pdp.home}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="font-semibold text-[#1C1917]">
          {lang === "bn" ? content.titleBn : content.titleEn}
        </span>
      </nav>

      {/* Matte Warm Espresso Header Banner */}
      <header className="rounded-lg border border-[#292524] bg-[#1C1917] px-5 py-6 sm:px-8 sm:py-8 text-white">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[#C2592B]/40 bg-[#C2592B]/20 px-2.5 py-1 text-[11px] font-semibold text-[#F4B89A]">
          <TopicIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{lang === "bn" ? content.badgeBn : content.badgeEn}</span>
        </span>
        <h1 className="mt-3 text-xl sm:text-3xl font-bold tracking-tight">
          {lang === "bn" ? content.titleBn : content.titleEn}
        </h1>
        <p className="mt-2 max-w-3xl text-xs sm:text-sm leading-relaxed text-stone-300">
          {lang === "bn" ? content.subtitleBn : content.subtitleEn}
        </p>
      </header>

      {/* Main Content + Sidebar Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          {content.sections.map((section, idx) => {
            const heading = lang === "bn" ? section.headingBn : section.headingEn;
            const paragraphs =
              lang === "bn" ? section.paragraphsBn : section.paragraphsEn;
            const bullets = lang === "bn" ? section.bulletsBn : section.bulletsEn;

            return (
              <section
                key={idx}
                id={idx === 1 && topic === "about" ? "showroom" : undefined}
                className="rounded-lg border border-[#E5E0D8] bg-white p-5 sm:p-6 space-y-3"
              >
                <h2 className="border-b border-[#E5E0D8] pb-2.5 text-base sm:text-lg font-bold text-[#1C1917]">
                  {heading}
                </h2>
                {paragraphs.map((para, pIdx) => (
                  <p
                    key={pIdx}
                    className="text-xs sm:text-sm leading-relaxed text-[#6B655E]"
                  >
                    {para}
                  </p>
                ))}
                {bullets && bullets.length > 0 && (
                  <ul className="space-y-2 rounded-md border border-[#E5E0D8] bg-[#FAF9F7] p-4">
                    {bullets.map((bullet, bIdx) => (
                      <li
                        key={bIdx}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-[#1C1917]"
                      >
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C2592B]"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>

        {/* Sticky Sidebar: Showroom Contact & Policy Navigation */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-lg border border-[#E5E0D8] bg-white p-5 space-y-4">
            <h2 className="border-b border-[#E5E0D8] pb-2.5 text-xs font-bold uppercase tracking-wider text-[#1C1917]">
              {t.footer.contactTitle}
            </h2>

            <ul className="space-y-3 text-xs text-[#6B655E]">
              <li className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#C2592B]"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-[#1C1917]">
                    {t.footer.showroomLabel}
                  </p>
                  <p className="mt-0.5">{showroomAddress}</p>
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone
                  className="h-4 w-4 shrink-0 text-[#C2592B]"
                  aria-hidden="true"
                />
                <a
                  href={hotlineHref}
                  className="font-semibold text-[#1C1917] hover:text-[#C2592B] tabular-nums"
                >
                  {hotlineDisplay}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail
                  className="h-4 w-4 shrink-0 text-[#C2592B]"
                  aria-hidden="true"
                />
                <a
                  href={`mailto:${storeSettings.support_email}`}
                  className="hover:text-[#C2592B] break-all"
                >
                  {storeSettings.support_email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock
                  className="h-4 w-4 shrink-0 text-[#C2592B]"
                  aria-hidden="true"
                />
                <span>{t.footer.hoursValue}</span>
              </li>
            </ul>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#C2592B] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#9E441E]"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{t.header.whatsapp}</span>
            </a>
          </div>

          <div className="rounded-lg border border-[#E5E0D8] bg-white p-5 space-y-3">
            <h2 className="border-b border-[#E5E0D8] pb-2.5 text-xs font-bold uppercase tracking-wider text-[#1C1917]">
              {t.footer.policiesTitle}
            </h2>
            <ul className="space-y-1.5">
              {RELATED_POLICY_LINKS.map((item) => {
                const active = item.topic === topic;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`flex items-center justify-between rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#1C1917] text-white"
                          : "bg-[#FAF9F7] text-[#1C1917] hover:border-[#C2592B] hover:text-[#C2592B]"
                      }`}
                    >
                      <span>{lang === "bn" ? item.labelBn : item.labelEn}</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
