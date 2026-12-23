import type { Metadata } from "next";
import AuthForm from "../auth-form";

export const metadata: Metadata = { title: "Connexion – Campus Flow", description: "Connecte-toi à Campus Flow pour retrouver tes notes, organiser tes études et suivre tes projets et opportunités." };

export default function LoginPage() { return <AuthForm mode="login" />; }
