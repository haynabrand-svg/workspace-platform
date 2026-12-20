import type { Metadata } from "next";
import AuthForm from "../auth-form";

export const metadata: Metadata = { title: "Créer un compte – CampusFlow", description: "Crée ton compte CampusFlow pour organiser tes études, tes notes, tes projets et tes prochaines opportunités." };

export default function RegisterPage() { return <AuthForm mode="register" />; }
