import type { Metadata } from "next";
import AuthForm from "../auth-form";

export const metadata: Metadata = { title: "Créer un compte – Campus Flow", description: "Crée ton compte Campus Flow pour organiser tes études, tes notes, tes projets et tes prochaines opportunités." };

export default function RegisterPage() { return <AuthForm mode="register" />; }
