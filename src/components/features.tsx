"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Features } from "@/lib/features";

const Ctx = createContext<Features>({ translate: false, refresh: false, analyze: false });
export const useFeatures = () => useContext(Ctx);
export const FeaturesProvider = ({ value, children }: { value: Features; children: ReactNode }) => <Ctx value={value}>{children}</Ctx>;
