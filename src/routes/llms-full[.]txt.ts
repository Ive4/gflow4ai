import { createFileRoute } from '@tanstack/react-router';
import { llmsText } from '@/site/machine';
export const Route=createFileRoute('/llms-full.txt')({staticData:{sitemap:false},server:{handlers:{GET:()=>new Response(llmsText(true),{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=3600'}})}}});
