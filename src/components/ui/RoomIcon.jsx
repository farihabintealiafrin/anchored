import {
  House, Sun, Target, Moon, BookOpen, Flame, Leaf, Heart, Lock, Settings, Menu, Search, Save, Sprout, Sunset, Cloud, CloudOff,
  MessageSquareQuote, HandHeart, MailOpen, Music, Wind, Volume2, HeartPulse, CloudRain, BellRing, Waves, Headphones, PencilLine,
  SquareCheck, Hourglass, Sparkles, TrendingUp, Archive, Palette, Pin, PinOff, Smartphone, CalendarDays, Bed, Frown, Annoyed,
  Meh, Smile, Laugh, Zap, Flower2, Quote, SquareParking, MoonStar, Clock, Wallet, Smartphone as Phone,
  ExternalLink, Bookmark, Sunrise, Check, RotateCcw, Minus, Plus, Pencil, X, Timer, Star, Undo2, ChevronDown, ChevronLeft, ChevronRight, GripVertical, GraduationCap, Library, Mic, ListChecks, FileText, Lightbulb, PiggyBank, Compass, Scale, BookMarked, ImageIcon, Award, DoorOpen, DoorClosed, Signpost, Gauge, ArrowUp, ArrowDown, History, ShieldCheck, ShoppingBasket, Dumbbell, Bus, Droplets, Footprints, Ruler, Salad, Utensils, ShoppingCart, Activity, CalendarHeart, Coins, Play, Pause, Square, ChevronUp, Upload, Paperclip, Users, ClipboardList, Images, FileUp, CalendarClock, Tag, Hammer, Power, Filter, Eraser, Gift, Shapes, Newspaper, Globe, Bell, BellOff, MonitorDown, Download, CalendarPlus, Bold, Italic, Underline, Strikethrough, List, ListOrdered, TextQuote, Heading, RemoveFormatting, Keyboard, Feather, Layers, LockOpen, Telescope, Briefcase, TriangleAlert, Route, MessageCircle, Send, Mail, NotebookPen, Trash2, ArchiveRestore, Columns3, Table2, CircleHelp,
  Battery, BatteryLow, Receipt, FlaskConical, Microscope, Bug, CalendarCheck2, Trophy,
  Hand, Sparkle,
  Umbrella
} from 'lucide-react';
import { headingText } from '../../lib/titleCase.js';

// Thin line icons (1.5px stroke) that take the colour of the text around them.
// Every icon in the app's chrome comes from here, so the look stays consistent. No emoji.
const ICONS = {
  House, Sun, Target, Moon, BookOpen, Flame, Leaf, Heart, Lock, Settings, Menu, Search, Save, Sprout, Sunset, Cloud, CloudOff,
  MessageSquareQuote, HandHeart, MailOpen, Music, Wind, Volume2, HeartPulse, CloudRain, BellRing, Waves, Headphones, PencilLine,
  SquareCheck, Hourglass, Sparkles, TrendingUp, Archive, Palette, Pin, PinOff, Smartphone, CalendarDays, Bed, Frown, Annoyed,
  Meh, Smile, Laugh, Zap, Flower2, Quote, SquareParking, MoonStar, Clock, Wallet, Phone,
  ExternalLink, Bookmark, Sunrise, Check, RotateCcw, Minus, Plus, Pencil, X, Timer, Star, Undo2, ChevronDown, ChevronLeft, ChevronRight, GripVertical, GraduationCap, Library, Mic, ListChecks, FileText, Lightbulb, PiggyBank, Compass, Scale, BookMarked, ImageIcon, Award, DoorOpen, DoorClosed, Signpost, Gauge, ArrowUp, ArrowDown, History, ShieldCheck, ShoppingBasket, Dumbbell, Bus, Droplets, Footprints, Ruler, Salad, Utensils, ShoppingCart, Activity, CalendarHeart, Coins, Play, Pause, Square, ChevronUp, Upload, Paperclip, Users, ClipboardList, Images, FileUp, CalendarClock, Tag, Hammer, Power, Filter, Eraser, Gift, Shapes, Newspaper, Globe, Bell, BellOff, MonitorDown, Download, CalendarPlus, Bold, Italic, Underline, Strikethrough, List, ListOrdered, TextQuote, Heading, RemoveFormatting, Keyboard, Feather, Layers, LockOpen, Telescope, Briefcase, TriangleAlert, Route, MessageCircle, Send, Mail, NotebookPen, Trash2, ArchiveRestore, Columns3, Table2, CircleHelp,
  Battery, BatteryLow, Receipt, FlaskConical, Microscope, Bug, CalendarCheck2, Trophy,
  Hand, Sparkle,
  Umbrella
};

export const ICON_NAMES = Object.keys(ICONS);

export default function RoomIcon({ name, size = 18, className = '', strokeWidth = 1.5 }) {
  const I = ICONS[name] || House;
  return <I size={size} strokeWidth={strokeWidth} absoluteStrokeWidth aria-hidden="true" focusable="false" className={`inline-block shrink-0 ${className}`} />;
}

/** The same thing under a general name, for icons that aren't rooms. */
export const Icon = RoomIcon;

/** A room's page heading: the room's line icon and its name. ("About this page" sits quietly at the page's foot.) */
export function RoomHeading({ icon, children }) {
  return (
    <div className="flex items-center gap-1">
      <h1 className="flex items-center gap-3 font-heading text-4xl text-[color:var(--shell-text)]">
        <RoomIcon name={icon} size={30} strokeWidth={1.5} className="text-[color:var(--shell-muted)]" />
        <span>{headingText(children)}</span>
      </h1>
    </div>
  );
}
