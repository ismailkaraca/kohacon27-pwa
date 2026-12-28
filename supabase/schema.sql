-- =============================================================================
-- KohaCon27 İstanbul — Supabase PostgreSQL Schema, RLS Policies, Realtime & Seed
-- Çalıştırmak için: Supabase Dashboard > SQL Editor > New query > Run
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. TABLOLAR
-- -----------------------------------------------------------------------------

create table if not exists public.speakers (
  id text primary key,
  name text not null,
  role_tr text not null,
  role_en text not null,
  org text not null,
  country text not null,
  flag text not null,
  initials text not null,
  color text not null default 'bg-koha-600',
  tags text[] not null default '{}',
  bio_tr text not null,
  bio_en text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id text primary key,
  day int not null check (day between 1 and 5),
  time_range text not null,
  hall text not null,
  is_live boolean not null default false,
  speaker_ids text[] not null default '{}',
  title_tr text not null,
  title_en text not null,
  desc_tr text not null,
  desc_en text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.venues (
  id text primary key,
  zone_key text unique not null,
  title_tr text not null,
  title_en text not null,
  badge text not null,
  desc_tr text not null,
  desc_en text not null,
  dir_tr text not null,
  dir_en text not null,
  wifi text not null,
  next_session_id text references public.sessions(id) on delete set null
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  org text not null default 'Koha Community',
  badge_category text not null default 'Attendee'
    check (badge_category in ('Attendee', 'Speaker', 'Developer', 'Organizer')),
  country text not null default 'Türkiye',
  reg_id text unique not null,
  app_role text not null default 'attendee'
    check (app_role in ('attendee', 'staff', 'moderator', 'admin')),
  updated_at timestamptz not null default now()
);

create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id text not null references public.sessions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, session_id)
);

create table if not exists public.checkins (
  id uuid primary key default gen_random_uuid(),
  attendee_uid uuid references auth.users(id) on delete set null,
  reg_id text not null,
  attendee_name text not null,
  attendee_org text not null,
  checkin_type text not null check (checkin_type in ('check-in', 'kit')),
  scanned_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (reg_id, checkin_type)
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  session_id text not null references public.sessions(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null,
  body text not null check (char_length(body) between 1 and 1000),
  votes int not null default 0 check (votes >= 0),
  approved boolean not null default false,
  answered boolean not null default false,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.question_votes (
  question_id uuid not null references public.questions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (question_id, user_id)
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references auth.users(id) on delete set null,
  title_tr text not null,
  title_en text not null,
  body_tr text not null,
  body_en text not null,
  time_label text not null,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. YARDIMCI FONKSİYON & OY SAYACI TETİKLEYİCİSİ
-- -----------------------------------------------------------------------------

create or replace function public.has_role(required_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and app_role = any(required_roles)
  );
$$;

create or replace function public.sync_question_votes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.questions set votes = votes + 1 where id = new.question_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.questions set votes = greatest(0, votes - 1) where id = old.question_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_question_votes_sync on public.question_votes;
create trigger trg_question_votes_sync
after insert or delete on public.question_votes
for each row execute function public.sync_question_votes();

-- -----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------

alter table public.speakers enable row level security;
alter table public.sessions enable row level security;
alter table public.venues enable row level security;
alter table public.profiles enable row level security;
alter table public.favorites enable row level security;
alter table public.checkins enable row level security;
alter table public.questions enable row level security;
alter table public.question_votes enable row level security;
alter table public.announcements enable row level security;

-- Public read for conference catalog
create policy "speakers_public_read" on public.speakers for select using (true);
create policy "speakers_admin_write" on public.speakers for all using (public.has_role(array['admin'])) with check (public.has_role(array['admin']));

create policy "sessions_public_read" on public.sessions for select using (true);
create policy "sessions_admin_write" on public.sessions for all using (public.has_role(array['admin'])) with check (public.has_role(array['admin']));

create policy "venues_public_read" on public.venues for select using (true);
create policy "venues_admin_write" on public.venues for all using (public.has_role(array['admin'])) with check (public.has_role(array['admin']));

create policy "announcements_public_read" on public.announcements for select using (true);
create policy "announcements_admin_write" on public.announcements for all using (public.has_role(array['admin', 'moderator'])) with check (public.has_role(array['admin', 'moderator']));

-- Profiles: own profile + staff/admin lookup
create policy "profiles_select_own_or_staff" on public.profiles for select
  using (auth.uid() = id or public.has_role(array['staff', 'admin']));
create policy "profiles_insert_own" on public.profiles for insert
  with check (auth.uid() = id and app_role = 'attendee');
create policy "profiles_update_own" on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and app_role = (select app_role from public.profiles where id = auth.uid()));

-- Favorites: strictly per owner
create policy "favorites_own_all" on public.favorites for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Check-ins: staff/admin create & list; attendee sees own check-in status
create policy "checkins_select" on public.checkins for select
  using (auth.uid() = attendee_uid or public.has_role(array['staff', 'admin']));
create policy "checkins_staff_insert" on public.checkins for insert
  with check (public.has_role(array['staff', 'admin']) and scanned_by = auth.uid());

-- Questions: approved public, pending visible to author & moderators
create policy "questions_select" on public.questions for select
  using (approved = true or auth.uid() = author_id or public.has_role(array['moderator', 'admin']));
create policy "questions_insert_auth" on public.questions for insert
  with check (auth.uid() = author_id and approved = false and pinned = false and answered = false and votes = 0);
create policy "questions_mod_update" on public.questions for update
  using (public.has_role(array['moderator', 'admin']))
  with check (public.has_role(array['moderator', 'admin']));
create policy "questions_delete_own_or_mod" on public.questions for delete
  using (auth.uid() = author_id or public.has_role(array['moderator', 'admin']));

-- Question votes: unique per user per question
create policy "votes_select_auth" on public.question_votes for select using (auth.role() = 'authenticated');
create policy "votes_insert_own" on public.question_votes for insert with check (auth.uid() = user_id);
create policy "votes_delete_own" on public.question_votes for delete using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 4. REALTIME YAYINLARI
-- -----------------------------------------------------------------------------
alter publication supabase_realtime add table public.sessions;
alter publication supabase_realtime add table public.announcements;
alter publication supabase_realtime add table public.questions;
alter publication supabase_realtime add table public.checkins;

-- -----------------------------------------------------------------------------
-- 5. BAŞLANGIÇ VERİLERİ (SEED DATA)
-- -----------------------------------------------------------------------------
insert into public.speakers (id, name, role_tr, role_en, org, country, flag, initials, color, tags, bio_tr, bio_en) values
('spk-1', 'Dr. Ahmet Demir', 'Kütüphane Sistemleri Daire Başkanı', 'Head of Library Systems', 'T.C. Kültür ve Turizm Bakanlığı (KYGM)', 'TR', '🇹🇷', 'AD', 'bg-koha-600', array['National Scale','Koha Architecture','Public Libraries'], 'Türkiye genelindeki 1.300''den fazla halk kütüphanesinin tek bir Koha otomasyon mimarisinde birleştirilmesi ve ölçeklenebilir açık kaynak dönüşümü süreçlerini yönetmektedir.', 'Leads the nationwide Koha ILS architecture unifying over 1,300 public libraries across Türkiye under the Directorate General for Libraries and Publications (KYGM).'),
('spk-2', 'Aroha Williams', 'Koha Çekirdek Geliştirici', 'Koha Core Developer & Release Maintainer', 'Catalyst Open Source', 'NZ', '🇳🇿', 'AW', 'bg-bosphorus-600', array['Core Dev','Elasticsearch','Performance'], 'Koha açık kaynak topluluğunda 10 yılı aşkın süredir sürüm yönetimi, Elasticsearch indeksleme performansı ve erişilebilirlik iyileştirmeleri üzerine çalışmaktadır.', 'Over a decade contributing to Koha release maintenance, high-throughput Elasticsearch indexing, and OPAC accessibility.'),
('spk-3', 'Lukas Lindner', 'API & Entegrasyon Mimarı', 'REST API & Integrations Architect', 'LMSCloud Europe', 'DE', '🇩🇪', 'LL', 'bg-slate-700', array['REST API','OpenAPI','Microservices'], 'Koha REST API standartları, OpenAPI dokümantasyonu ve üçüncü parti keşif sistemleri ile gerçek zamanlı entegrasyonlar geliştirmektedir.', 'Specializes in Koha REST API standards, OpenAPI specifications, and modern discovery layer integrations.'),
('spk-4', 'Zeynep Kaya', 'Kıdemli Kataloglama & MARC21 Uzmanı', 'Senior Cataloging & Metadata Specialist', 'Rami Kütüphanesi', 'TR', '🇹🇷', 'ZK', 'bg-emerald-700', array['MARC21','RDA','Linked Data'], 'Rami Kütüphanesi bünyesinde RDA standartları, otorite kayıtları ve Koha kataloglama iş akışlarının modernizasyonu üzerine çalışmalar yürütmektedir.', 'Focuses on RDA cataloging workflows, authority control, and Linked Open Data adoption at Rami Library.'),
('spk-5', 'Tomasz Kowalski', 'QA Ekibi & Hackfest Koordinatörü', 'QA Team Lead & Hackfest Coordinator', 'OpenLib Polska', 'PL', '🇵🇱', 'TK', 'bg-amber-600', array['QA','Bugzilla','Hackfest'], 'Koha Bugzilla kalite güvence (QA) süreçleri, yeni geliştiricilerin topluluğa kazandırılması ve uluslararası Hackfest organizasyonlarında aktif rol almaktadır.', 'Coordinates Koha QA workflows, mentors new contributors on Bugzilla patch testing, and facilitates international Hackfest sprints.')
on conflict (id) do nothing;

insert into public.sessions (id, day, time_range, hall, is_live, speaker_ids, title_tr, title_en, desc_tr, desc_en) values
('ses-1', 1, '09:30 – 10:45', 'F1 Main Auditorium', true, array['spk-1'], 'Açılış Töreni & Türkiye''nin 1.300+ Halk Kütüphanesi Koha Mimarisi', 'Opening Ceremony & Türkiye''s 1,300+ Public Libraries Koha Architecture', 'KYGM ev sahipliğinde KohaCon27 açılışı ve dünyanın en büyük ulusal Koha kurulumlarından birinin teknik hikayesi.', 'Official KohaCon27 welcome by KYGM and architectural deep-dive into one of the world''s largest national Koha deployments.'),
('ses-2', 1, '11:15 – 12:15', 'F1 Main Auditorium', false, array['spk-2'], 'Yüksek Ölçekte Elasticsearch ve Koha Performans Optimizasyonu', 'Elasticsearch & Koha Performance at Scale', 'Milyonlarca bibliyografik kayıtta arama gecikmesini düşürme ve indeksleme stratejileri.', 'Indexing strategies and query tuning for multi-million bibliographic record catalogs.'),
('ses-3', 1, '14:00 – 15:30', 'Rami Courtyard', false, array['spk-4'], 'Hoş Geldiniz Kahvesi & Rami Kütüphanesi Tarihi Avlu Turu', 'Welcome Coffee & Guided Rami Library Courtyard Tour', 'Rami Kışlası''ndan modern kültür kampüsüne dönüşüm ve katılımcılar arası tanışma.', 'Networking over Turkish coffee and a guided tour of the historic Rami Library courtyard.'),
('ses-4', 2, '10:00 – 11:00', 'F1 Main Auditorium', false, array['spk-3'], 'Koha REST API & Modern Kurumsal Entegrasyonlar', 'Koha REST API & Modern Integrations', 'OpenAPI ile mobil uygulamalar, e-devlet kimlik doğrulama ve harici servis bağlantıları.', 'Building mobile apps, SSO gateways, and external service connectors using Koha''s REST API.'),
('ses-5', 2, '11:30 – 12:30', 'F2 Seminar Hall', false, array['spk-4'], 'Koha''da RDA, Otorite Kayıtları ve Bağlı Açık Veri (Linked Data)', 'RDA, Authority Control & Linked Open Data in Koha', 'Kataloglama kalitesini artıran pratik iş akışları ve çok dilli otorite yönetimi.', 'Practical workflows for multilingual authority management and Linked Data readiness.'),
('ses-6', 3, '10:30 – 12:00', 'F1 Main Auditorium', false, array['spk-2','spk-3','spk-5'], 'Topluluk Kısa Sunumları (Community Lightning Talks)', 'Community Lightning Talks (5-Min Demos)', 'Dünyanın dört bir yanından kütüphaneci ve geliştiricilerin 5 dakikalık hızlı proje sunumları.', 'Fast-paced 5-minute showcases of plugins, OPAC themes, and library stories from global attendees.'),
('ses-7', 4, '09:30 – 17:00', 'Hackfest Lab', false, array['spk-5','spk-2'], 'Hackfest 1. Gün: Hata Avı (Bug Squashing) & Yama Testi', 'Hackfest Day 1: Bug Squashing & Patch Testing Sprint', 'Koha Testing Docker kurulumu, Bugzilla sign-off eğitimi ve canlı kod geliştirme masaları.', 'Hands-on Koha Testing Docker setup, Bugzilla sign-off mentoring, and collaborative coding tables.'),
('ses-8', 5, '14:30 – 16:00', 'F1 Main Auditorium', false, array['spk-1','spk-5'], 'Hackfest Çıktıları, KohaCon28 Duyurusu ve Kapanış', 'Hackfest Demos, KohaCon28 Handover & Closing Ceremony', 'İki günde tamamlanan yamaların sunumu ve İstanbul kapanış konuşması.', 'Showcase of merged patches, community awards, and official closing of KohaCon27 İstanbul.')
on conflict (id) do nothing;

insert into public.venues (id, zone_key, title_tr, title_en, badge, desc_tr, desc_en, dir_tr, dir_en, wifi, next_session_id) values
('f1-main-auditorium', 'F1 Main Auditorium', 'F1 Büyük Salon (Ana Oditoryum)', 'F1 Main Auditorium', '500 Kişi • Doğu Kanadı', 'Açılış töreni, ana konuşmalar, paneller ve kapanış oturumlarının gerçekleştiği ana konferans salonu. Simultane çeviri (TR/EN) desteklidir.', 'Main conference hall for keynotes, panels, and ceremonies. Simultaneous interpretation (TR/EN) headsets available at the entrance.', 'Ana kapıdan girip Orta Avlu''yu sağınızdan takip ederek 80 metre ilerleyin (Doğu Kanadı Girişi).', 'Enter the main gate and walk 80m along the right side of the Central Courtyard (East Wing).', 'KohaCon27_Guest • Engelsiz Erişim / Wheelchair Accessible', 'ses-1'),
('f2-seminar-hall', 'F2 Seminar Hall', 'F2 Seminer Salonu', 'F2 Seminar Hall', '120 Kişi • Kuzey Kanadı', 'Kataloglama, MARC21, RDA ve kütüphane yönetimi odaklı paralel oturumlar için tasarlanmış salon.', 'Dedicated hall for parallel tracks covering cataloging, MARC21, RDA, and library administration.', 'Orta Avlu''nun kuzey yürüyüş yolundan düz ilerleyin, F2 tabelasını takip edin.', 'Follow the northern courtyard walkway straight ahead to the F2 entrance.', 'KohaCon27_Guest • Asansör & Rampa Mevcut', 'ses-5'),
('hackfest-lab', 'Hackfest Lab', 'Hackfest Laboratuvarı', 'Hackfest Lab', '150 Kişi • Batı Kanadı', '26–27 Ağustos Hackfest günleri boyunca yüksek hızlı fiber internet, masa prizleri ve grup çalışma masaları ile donatılmış alan.', 'Equipped with high-speed fiber Wi-Fi, power strips at every table, and collaborative sprint pods for Hackfest days.', 'Ana kapıdan girdikten sonra sol kanat koridorunu 60 metre takip edin.', 'From the main gate, follow the West Wing corridor for 60 meters.', 'KohaCon27_Hackfest (5GHz) • Power Strips Ready', 'ses-7'),
('rami-courtyard', 'Rami Courtyard', 'Rami Orta Avlu (Millet Bahçesi)', 'Rami Central Courtyard', 'Açık Hava • Merkez', 'Tarihi Rami Kışlası''nın kalbindeki geniş yeşil avlu. Açık hava networking, toplu fotoğraf çekimi ve dinlenme alanı.', 'Iconic historic green courtyard at the heart of Rami Library. Used for outdoor networking, group photos, and breaks.', 'Kayıt masasının hemen arkasındaki kemerli geçitten doğrudan ulaşabilirsiniz.', 'Directly accessible through the arched passage behind the Registration Desk.', 'KohaCon27_Guest • Açık Alan / Open Air', 'ses-3'),
('registration-desk', 'Registration Desk', 'Kayıt & QR Check-in Masası', 'Registration & QR Check-in Desk', 'Güney Ana Giriş', 'QR yaka kartı doğrulama, konferans çantası teslimi ve uluslararası katılımcı karşılama noktası.', 'QR badge scanning, conference swag kit pickup, and attendee welcome desk.', 'Rami Kütüphanesi Ana Giriş Kapısı''nın hemen iç kısmında yer alır.', 'Located immediately inside the Rami Library Main Entrance Gate.', '08:30 – 17:30 Açık / Open Daily', null),
('coffee-tea-lounge', 'Coffee & Tea Lounge', 'Kahve & Çay İkram Alanı', 'Coffee & Tea Lounge', 'Doğu Avlu Kenarı', 'Oturum aralarında Türk kahvesi, çay, soğuk içecekler ve geleneksel ikramların sunulduğu buluşma alanı.', 'Turkish coffee, tea, refreshments, and snacks served during all conference breaks.', 'F1 Büyük Salon çıkışının hemen karşısında, avlu kenarındadır.', 'Directly across from the F1 Main Auditorium exit facing the courtyard.', 'Gün boyu ikram / All-day refreshments', null),
('prayer-room', 'Prayer Room', 'Mescit & Dinlenme', 'Prayer Room (Mescit)', 'Batı Kanadı', 'Kadın ve erkek katılımcılar için ayrı abdesthane ve sessiz ibadet alanı.', 'Quiet prayer rooms with ablution facilities for male and female attendees.', 'Hackfest Lab yanındaki iç koridordan 20 metre ileride.', '20 meters past the Hackfest Lab along the inner corridor.', 'Sessiz Alan / Quiet Zone', null),
('info-desk', 'Info Desk', 'Danışma & Ulaşım Masası', 'Info & Shuttle Desk', 'Güney Kanadı', 'İstanbul ulaşım kartı, servis (shuttle) saatleri, şehir turu ve acil destek bilgileri.', 'Shuttle bus schedules, Istanbulkart transit help, city tips, and accessibility support.', 'Kayıt Masası''nın hemen sağında yer alır.', 'Located immediately to the right of the Registration Desk.', 'TR / EN Destek / Bilingual Staff', null)
on conflict (id) do nothing;

insert into public.announcements (title_tr, title_en, body_tr, body_en, time_label) values
('Rami Kütüphanesi''ne Hoş Geldiniz!', 'Welcome to Rami Library, İstanbul!', 'KohaCon27 başladı! Resmi program ve güncellemeler için kohacon27.ktb.gov.tr adresini de takip edebilirsiniz.', 'Welcome to KohaCon27! Check this feed or kohacon27.ktb.gov.tr for live updates.', '08:45'),
('Konferans Wi-Fi & Servis Bilgileri', 'Conference Wi-Fi & Shuttle Bus Times', 'Wi-Fi Ağı: KohaCon27_Guest • Şifre: Rami2027. Taksim ve Eminönü servisleri 17:45''te ana kapıdan kalkacaktır.', 'Wi-Fi: KohaCon27_Guest • Pass: Rami2027. Evening shuttles to Taksim & Eminönü depart at 17:45 from the Main Gate.', '09:10'),
('Hackfest Kayıt ve Masa Seçimi', 'Hackfest Registration & Table Sign-up', '26–27 Ağustos Hackfest günleri için çalışma masası tercihlerinizi Danışma Masasına iletebilirsiniz.', 'Please confirm your Hackfest sprint table at the Info Desk before Wednesday 16:00.', '10:00');
