--
-- PostgreSQL database dump
--

\restrict 2YemfUzRgenn4FEiMclEjfcTUiGxctf0iLZYif6Kh35Q8QUwARhtcpuZCdgr8GA

-- Dumped from database version 17.10 (Debian 17.10-0+deb13u1)
-- Dumped by pg_dump version 17.10 (Debian 17.10-0+deb13u1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: yilkal
--

-- *not* creating schema, since initdb creates it


ALTER SCHEMA public OWNER TO yilkal;

--
-- Name: language_preference_enum; Type: TYPE; Schema: public; Owner: yilkal
--

CREATE TYPE public.language_preference_enum AS ENUM (
    'English',
    'Amharic'
);


ALTER TYPE public.language_preference_enum OWNER TO yilkal;

--
-- Name: service_request_priority; Type: TYPE; Schema: public; Owner: yilkal
--

CREATE TYPE public.service_request_priority AS ENUM (
    'Normal',
    'Urgent'
);


ALTER TYPE public.service_request_priority OWNER TO yilkal;

--
-- Name: service_request_status; Type: TYPE; Schema: public; Owner: yilkal
--

CREATE TYPE public.service_request_status AS ENUM (
    'Pending',
    'Validating',
    'Assigned',
    'InProgress',
    'Resolved',
    'Rejected',
    'Completed'
);


ALTER TYPE public.service_request_status OWNER TO yilkal;

--
-- Name: service_request_type; Type: TYPE; Schema: public; Owner: yilkal
--

CREATE TYPE public.service_request_type AS ENUM (
    'Outage',
    'NewConnection',
    'Relocation',
    'NameChange',
    'TariffChange',
    'MeterSeparation'
);


ALTER TYPE public.service_request_type OWNER TO yilkal;

--
-- Name: user_role_enum; Type: TYPE; Schema: public; Owner: yilkal
--

CREATE TYPE public.user_role_enum AS ENUM (
    'customer',
    'business',
    'technician',
    'admin',
    'supervisor'
);


ALTER TYPE public.user_role_enum OWNER TO yilkal;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: ChatMessage; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public."ChatMessage" (
    id bigint NOT NULL,
    conversation_id text,
    sender_id integer NOT NULL,
    sender_role character varying(50) NOT NULL,
    recipient_id integer,
    parent_message_id bigint,
    service_request_id integer,
    message text NOT NULL,
    message_type character varying(50) DEFAULT 'text'::character varying,
    attachments jsonb,
    metadata jsonb,
    is_deleted boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    read_at timestamp with time zone
);


ALTER TABLE public."ChatMessage" OWNER TO yilkal;

--
-- Name: ChatMessage_id_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public."ChatMessage_id_seq"
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."ChatMessage_id_seq" OWNER TO yilkal;

--
-- Name: ChatMessage_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public."ChatMessage_id_seq" OWNED BY public."ChatMessage".id;


--
-- Name: ServiceRequest; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public."ServiceRequest" (
    "ticketID" integer NOT NULL,
    "requestType" public.service_request_type NOT NULL,
    location_text text,
    status public.service_request_status DEFAULT 'Pending'::public.service_request_status,
    "submissionDate" timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    priority public.service_request_priority DEFAULT 'Normal'::public.service_request_priority,
    "technicianID" integer,
    "userID" integer,
    description text
);


ALTER TABLE public."ServiceRequest" OWNER TO yilkal;

--
-- Name: ServiceRequest_ticketID_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public."ServiceRequest_ticketID_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."ServiceRequest_ticketID_seq" OWNER TO yilkal;

--
-- Name: ServiceRequest_ticketID_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public."ServiceRequest_ticketID_seq" OWNED BY public."ServiceRequest"."ticketID";


--
-- Name: admin_profiles; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.admin_profiles (
    "profileID" integer NOT NULL,
    "userID" integer,
    "firstName" character varying(50),
    "lastName" character varying(50),
    "employeeID" character varying(50) NOT NULL,
    language_preference character varying(10) DEFAULT 'en'::character varying,
    "canManageUsers" boolean DEFAULT true,
    "canConfigureSystem" boolean DEFAULT true,
    "canPostNotices" boolean DEFAULT true,
    "canAssignTasks" boolean DEFAULT true,
    "canValidateDocuments" boolean DEFAULT true,
    "canViewReports" boolean DEFAULT true,
    dashboard_prefs jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.admin_profiles OWNER TO yilkal;

--
-- Name: admin_profiles_profileID_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public."admin_profiles_profileID_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."admin_profiles_profileID_seq" OWNER TO yilkal;

--
-- Name: admin_profiles_profileID_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public."admin_profiles_profileID_seq" OWNED BY public.admin_profiles."profileID";


--
-- Name: announcement1; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.announcement1 (
    id integer NOT NULL,
    title character varying(255) NOT NULL,
    content text NOT NULL,
    type character varying(50) DEFAULT 'info'::character varying,
    date character varying(100),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    priority integer DEFAULT 1,
    is_active boolean DEFAULT true,
    start_at timestamp without time zone,
    expires_at timestamp without time zone,
    created_by integer
);


ALTER TABLE public.announcement1 OWNER TO yilkal;

--
-- Name: announcement1_id_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public.announcement1_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.announcement1_id_seq OWNER TO yilkal;

--
-- Name: announcement1_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public.announcement1_id_seq OWNED BY public.announcement1.id;


--
-- Name: business_profiles; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.business_profiles (
    "profileID" integer NOT NULL,
    "userID" integer,
    "organizationName" character varying(255),
    "organizationType" character varying(100),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.business_profiles OWNER TO yilkal;

--
-- Name: business_profiles_profileID_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public."business_profiles_profileID_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."business_profiles_profileID_seq" OWNER TO yilkal;

--
-- Name: business_profiles_profileID_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public."business_profiles_profileID_seq" OWNED BY public.business_profiles."profileID";


--
-- Name: customer_profiles; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.customer_profiles (
    "profileID" integer NOT NULL,
    "userID" integer,
    firstname character varying(50),
    lastname character varying(50),
    "pbNumber" character varying(50),
    city character varying(100),
    woreda character varying(100),
    subcity character varying(100),
    "housePlotNumber" character varying(100),
    "nearbyLandmark" character varying(255),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.customer_profiles OWNER TO yilkal;

--
-- Name: customer_profiles_profileID_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public."customer_profiles_profileID_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."customer_profiles_profileID_seq" OWNER TO yilkal;

--
-- Name: customer_profiles_profileID_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public."customer_profiles_profileID_seq" OWNED BY public.customer_profiles."profileID";


--
-- Name: new_connection_requests; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.new_connection_requests (
    id integer NOT NULL,
    service_request_id integer,
    ticket_id character varying(100),
    user_id integer,
    full_name character varying(255),
    phone character varying(50),
    city character varying(100),
    subcity character varying(100),
    woreda character varying(100),
    house_number character varying(100),
    tariff_plan character varying(50) DEFAULT 'standard'::character varying NOT NULL,
    documents jsonb DEFAULT '[]'::jsonb,
    status character varying(50) DEFAULT 'pending'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.new_connection_requests OWNER TO yilkal;

--
-- Name: new_connection_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public.new_connection_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.new_connection_requests_id_seq OWNER TO yilkal;

--
-- Name: new_connection_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public.new_connection_requests_id_seq OWNED BY public.new_connection_requests.id;


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.notifications (
    id integer NOT NULL,
    user_id integer,
    type character varying(50) DEFAULT 'info'::character varying,
    title character varying(255) NOT NULL,
    message text NOT NULL,
    is_read boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.notifications OWNER TO yilkal;

--
-- Name: notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public.notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.notifications_id_seq OWNER TO yilkal;

--
-- Name: notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public.notifications_id_seq OWNED BY public.notifications.id;


--
-- Name: outages; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.outages (
    id integer NOT NULL,
    location character varying(255) NOT NULL,
    coordinates jsonb,
    outage_type character varying(100),
    reason character varying(255),
    description text,
    estimated_affected character varying(50),
    urgency character varying(50) DEFAULT 'medium'::character varying,
    status character varying(50) DEFAULT 'pending'::character varying,
    reported_by integer,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.outages OWNER TO yilkal;

--
-- Name: outages_id_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public.outages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.outages_id_seq OWNER TO yilkal;

--
-- Name: outages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public.outages_id_seq OWNED BY public.outages.id;


--
-- Name: payments; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.payments (
    id integer NOT NULL,
    service_request_id integer,
    bp_number character varying(100),
    service_type character varying(100),
    amount numeric(12,2) NOT NULL,
    currency character varying(10) DEFAULT 'ETB'::character varying,
    payment_method character varying(100),
    fee_breakdown jsonb,
    total_amount numeric(12,2),
    due_date date,
    status character varying(50) DEFAULT 'pending'::character varying,
    transaction_reference character varying(200),
    receipt_path character varying(1000),
    paid_at timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT payments_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'pending_verification'::character varying, 'confirmed'::character varying, 'rejected'::character varying, 'failed'::character varying])::text[])))
);


ALTER TABLE public.payments OWNER TO yilkal;

--
-- Name: payments_id_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public.payments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.payments_id_seq OWNER TO yilkal;

--
-- Name: payments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public.payments_id_seq OWNED BY public.payments.id;


--
-- Name: relocation_requests; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.relocation_requests (
    id integer NOT NULL,
    service_request_id integer,
    ticket_id character varying(100),
    user_id integer,
    new_subcity character varying(100),
    new_house_plot_number character varying(100),
    new_woreda character varying(100),
    nearby_landmark text,
    relocation_reason text,
    supporting_documents jsonb DEFAULT '[]'::jsonb,
    documents jsonb DEFAULT '[]'::jsonb,
    status character varying(50) DEFAULT 'pending'::character varying,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.relocation_requests OWNER TO yilkal;

--
-- Name: relocation_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public.relocation_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.relocation_requests_id_seq OWNER TO yilkal;

--
-- Name: relocation_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public.relocation_requests_id_seq OWNED BY public.relocation_requests.id;


--
-- Name: service_requests; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.service_requests (
    id integer NOT NULL,
    ticket_id character varying(50) NOT NULL,
    service_type character varying(100) NOT NULL,
    full_name character varying(255) NOT NULL,
    phone character varying(20) NOT NULL,
    city character varying(100),
    woreda character varying(100),
    kebele character varying(100),
    house_plot_number character varying(100),
    nearby_landmark character varying(255),
    full_address text NOT NULL,
    documents jsonb,
    status character varying(50) DEFAULT 'pending'::character varying,
    priority character varying(50) DEFAULT 'medium'::character varying,
    assigned_to integer,
    supervisor_notes text,
    created_by integer,
    pb_number character varying(50),
    payment_required boolean DEFAULT false,
    invoice_amount numeric(12,2),
    payment_status character varying(50) DEFAULT 'unpaid'::character varying,
    payment_due_date date,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT service_requests_payment_status_check CHECK (((payment_status)::text = ANY ((ARRAY['unpaid'::character varying, 'pending'::character varying, 'paid'::character varying, 'overdue'::character varying])::text[])))
);


ALTER TABLE public.service_requests OWNER TO yilkal;

--
-- Name: service_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public.service_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.service_requests_id_seq OWNER TO yilkal;

--
-- Name: service_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public.service_requests_id_seq OWNED BY public.service_requests.id;


--
-- Name: supervisor_profiles; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.supervisor_profiles (
    "profileID" integer NOT NULL,
    "userID" integer,
    "firstName" character varying(50),
    "lastName" character varying(50),
    "employeeID" character varying(50) NOT NULL,
    "phoneNumber" character varying(20),
    "workZones" text[],
    schedule jsonb,
    region character varying(100),
    district character varying(100),
    "teamSize" integer DEFAULT 0,
    "canAssignTasks" boolean DEFAULT false,
    "canValidateDocuments" boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.supervisor_profiles OWNER TO yilkal;

--
-- Name: supervisor_profiles_profileID_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public."supervisor_profiles_profileID_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."supervisor_profiles_profileID_seq" OWNER TO yilkal;

--
-- Name: supervisor_profiles_profileID_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public."supervisor_profiles_profileID_seq" OWNED BY public.supervisor_profiles."profileID";


--
-- Name: technician_profiles; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.technician_profiles (
    "profileID" integer NOT NULL,
    "userID" integer,
    "firstName" character varying(50),
    "lastName" character varying(50),
    "employeeID" character varying(50) NOT NULL,
    "phoneNumber" character varying(20),
    "workZones" text[],
    schedule jsonb,
    specialization character varying(100),
    "isAvailable" boolean DEFAULT true,
    "assignedRegion" character varying(100),
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.technician_profiles OWNER TO yilkal;

--
-- Name: technician_profiles_profileID_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public."technician_profiles_profileID_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public."technician_profiles_profileID_seq" OWNER TO yilkal;

--
-- Name: technician_profiles_profileID_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public."technician_profiles_profileID_seq" OWNED BY public.technician_profiles."profileID";


--
-- Name: users_userid_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public.users_userid_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_userid_seq OWNER TO yilkal;

--
-- Name: users; Type: TABLE; Schema: public; Owner: yilkal
--

CREATE TABLE public.users (
    id integer NOT NULL,
    "userID" integer DEFAULT nextval('public.users_userid_seq'::regclass),
    email character varying(255) NOT NULL,
    username character varying(100),
    password character varying(255),
    password_hash character varying(255),
    first_name character varying(100),
    last_name character varying(100),
    role character varying(50) DEFAULT 'customer'::character varying,
    "phoneNumber" character varying(20),
    phone character varying(20),
    address text,
    bp_number character varying(50),
    city character varying(100),
    woreda character varying(100),
    subcity character varying(100),
    kebele character varying(100),
    house_plot_number character varying(100),
    nearby_landmark character varying(255),
    map_location jsonb,
    "languagePreference" character varying(20) DEFAULT 'English'::character varying,
    language_preference character varying(20) DEFAULT 'english'::character varying,
    account_type character varying(20) DEFAULT 'individual'::character varying,
    organization_name character varying(255),
    organization_type character varying(100),
    is_active boolean DEFAULT true,
    "isActive" boolean DEFAULT true,
    email_verified boolean DEFAULT false,
    "lastLogin" timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    "createdAt" timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.users OWNER TO yilkal;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: yilkal
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO yilkal;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: yilkal
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: ChatMessage id; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public."ChatMessage" ALTER COLUMN id SET DEFAULT nextval('public."ChatMessage_id_seq"'::regclass);


--
-- Name: ServiceRequest ticketID; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public."ServiceRequest" ALTER COLUMN "ticketID" SET DEFAULT nextval('public."ServiceRequest_ticketID_seq"'::regclass);


--
-- Name: admin_profiles profileID; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.admin_profiles ALTER COLUMN "profileID" SET DEFAULT nextval('public."admin_profiles_profileID_seq"'::regclass);


--
-- Name: announcement1 id; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.announcement1 ALTER COLUMN id SET DEFAULT nextval('public.announcement1_id_seq'::regclass);


--
-- Name: business_profiles profileID; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.business_profiles ALTER COLUMN "profileID" SET DEFAULT nextval('public."business_profiles_profileID_seq"'::regclass);


--
-- Name: customer_profiles profileID; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.customer_profiles ALTER COLUMN "profileID" SET DEFAULT nextval('public."customer_profiles_profileID_seq"'::regclass);


--
-- Name: new_connection_requests id; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.new_connection_requests ALTER COLUMN id SET DEFAULT nextval('public.new_connection_requests_id_seq'::regclass);


--
-- Name: notifications id; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.notifications ALTER COLUMN id SET DEFAULT nextval('public.notifications_id_seq'::regclass);


--
-- Name: outages id; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.outages ALTER COLUMN id SET DEFAULT nextval('public.outages_id_seq'::regclass);


--
-- Name: payments id; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.payments ALTER COLUMN id SET DEFAULT nextval('public.payments_id_seq'::regclass);


--
-- Name: relocation_requests id; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.relocation_requests ALTER COLUMN id SET DEFAULT nextval('public.relocation_requests_id_seq'::regclass);


--
-- Name: service_requests id; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.service_requests ALTER COLUMN id SET DEFAULT nextval('public.service_requests_id_seq'::regclass);


--
-- Name: supervisor_profiles profileID; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.supervisor_profiles ALTER COLUMN "profileID" SET DEFAULT nextval('public."supervisor_profiles_profileID_seq"'::regclass);


--
-- Name: technician_profiles profileID; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.technician_profiles ALTER COLUMN "profileID" SET DEFAULT nextval('public."technician_profiles_profileID_seq"'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: ChatMessage; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public."ChatMessage" (id, conversation_id, sender_id, sender_role, recipient_id, parent_message_id, service_request_id, message, message_type, attachments, metadata, is_deleted, created_at, read_at) FROM stdin;
1	5	1	admin	5	\N	\N	hy	text	\N	\N	f	2026-05-29 11:21:32.899878-04	\N
2	6	6	supervisor	\N	\N	\N	yes	text	\N	\N	f	2026-05-30 06:25:17.262271-04	2026-05-30 06:25:22.732127-04
3	6	6	supervisor	\N	\N	\N	yes	text	\N	\N	f	2026-05-30 06:25:17.294037-04	2026-05-30 06:25:22.732127-04
4	6	6	supervisor	\N	\N	\N	yes	text	\N	\N	f	2026-05-30 06:25:17.334442-04	2026-05-30 06:25:22.732127-04
5	6	6	supervisor	\N	\N	\N	yes	text	\N	\N	f	2026-05-30 06:25:17.335759-04	2026-05-30 06:25:22.732127-04
6	6	6	supervisor	\N	\N	\N	yes	text	\N	\N	f	2026-05-30 06:25:17.345806-04	2026-05-30 06:25:22.732127-04
7	6	6	supervisor	\N	\N	\N	yes	text	\N	\N	f	2026-05-30 06:25:17.417611-04	2026-05-30 06:25:22.732127-04
8	6	9	technician	6	\N	\N	y	text	\N	\N	f	2026-05-31 01:03:57.218125-04	\N
\.


--
-- Data for Name: ServiceRequest; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public."ServiceRequest" ("ticketID", "requestType", location_text, status, "submissionDate", priority, "technicianID", "userID", description) FROM stdin;
1	NewConnection	Addis Ababa	Pending	2026-05-30 06:56:50.195659	Normal	\N	8	{"fullName":"yilu yilu","phone":"0987878787","city":"Addis Ababa","subCity":"Arada","woreda":"6","houseNumber":"","tariffPlan":"residential-medium","documents":[{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780138610120-950943485.png","path":"/uploads/SRV-2024-04203/documents-1780138610120-950943485.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T10:56:50.139Z","index":0},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780138610125-292490333.png","path":"/uploads/SRV-2024-04203/documents-1780138610125-292490333.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T10:56:50.140Z","index":1},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780138610134-717705972.png","path":"/uploads/SRV-2024-04203/documents-1780138610134-717705972.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T10:56:50.140Z","index":2}]}
2	NewConnection	Addis Ababa	Pending	2026-05-30 06:57:46.831136	Normal	\N	8	{"fullName":"yilu yilu","phone":"0987878787","city":"Addis Ababa","subCity":"Arada","woreda":"6","houseNumber":"","tariffPlan":"residential-low","documents":[{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780138666791-126499398.png","path":"/uploads/SRV-2024-08517/documents-1780138666791-126499398.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T10:57:46.797Z","index":0},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780138666793-14563391.png","path":"/uploads/SRV-2024-08517/documents-1780138666793-14563391.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T10:57:46.797Z","index":1},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780138666796-377484353.png","path":"/uploads/SRV-2024-08517/documents-1780138666796-377484353.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T10:57:46.797Z","index":2}]}
3	NewConnection	Addis Ababa	Pending	2026-05-30 07:11:10.734199	Normal	\N	8	{"fullName":"yilu yilu","phone":"0987878787","city":"Addis Ababa","subCity":"Arada","woreda":"6","houseNumber":"","tariffPlan":"residential-low","documents":[{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780139470684-285861321.png","path":"/uploads/SRV-2024-02330/documents-1780139470684-285861321.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T11:11:10.693Z","index":0},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780139470685-230731335.png","path":"/uploads/SRV-2024-02330/documents-1780139470685-230731335.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T11:11:10.693Z","index":1},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780139470689-32484350.png","path":"/uploads/SRV-2024-02330/documents-1780139470689-32484350.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T11:11:10.693Z","index":2}]}
4	NewConnection	Addis Ababa	Pending	2026-05-30 11:51:05.478356	Normal	\N	8	{"fullName":"yilu yilu","phone":"0987878787","city":"Addis Ababa","subCity":"Arada","woreda":"6","houseNumber":"","tariffPlan":"residential-low","documents":[{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780156263798-559127867.png","path":"/uploads/SRV-2024-03274/documents-1780156263798-559127867.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T15:51:05.133Z","index":0},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780156264382-76497210.png","path":"/uploads/SRV-2024-03274/documents-1780156264382-76497210.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T15:51:05.133Z","index":1},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780156264901-113490642.png","path":"/uploads/SRV-2024-03274/documents-1780156264901-113490642.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T15:51:05.133Z","index":2}]}
5	NewConnection	Addis Ababa	Pending	2026-05-30 11:55:48.672283	Normal	\N	8	{"fullName":"yilu yilu","phone":"0987878787","city":"Addis Ababa","subCity":"Arada","woreda":"6","houseNumber":"","tariffPlan":"residential-low","documents":[{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780156548597-85468424.png","path":"/uploads/SRV-2024-00494/documents-1780156548597-85468424.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T15:55:48.606Z","index":0},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780156548601-713524669.png","path":"/uploads/SRV-2024-00494/documents-1780156548601-713524669.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T15:55:48.606Z","index":1},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780156548603-372528313.png","path":"/uploads/SRV-2024-00494/documents-1780156548603-372528313.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T15:55:48.606Z","index":2}]}
6	NewConnection	Addis Ababa	Pending	2026-05-30 12:07:46.250543	Normal	\N	8	{"fullName":"yilu yilu","phone":"0987878787","city":"Addis Ababa","subCity":"Arada","woreda":"6","houseNumber":"","tariffPlan":"residential-low","documents":[{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780157263829-402098253.png","path":"/uploads/SR-new-service-1780157263701/documents-1780157263829-402098253.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T16:07:44.171Z","index":0},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780157263846-527368085.png","path":"/uploads/SR-new-service-1780157263701/documents-1780157263846-527368085.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T16:07:44.171Z","index":1},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780157264048-855605391.png","path":"/uploads/SR-new-service-1780157263701/documents-1780157264048-855605391.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T16:07:44.171Z","index":2}]}
7	NewConnection	Addis Ababa	Pending	2026-05-30 12:19:43.564665	Normal	\N	8	{"fullName":"yilu yilu","phone":"0987878787","city":"Addis Ababa","subCity":"Arada","woreda":"6","houseNumber":"","tariffPlan":"residential-low","documents":[{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780157981843-821976139.png","path":"/uploads/SR-new-service-1780157981833/documents-1780157981843-821976139.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T16:19:41.851Z","index":0},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780157981845-432931294.png","path":"/uploads/SR-new-service-1780157981833/documents-1780157981845-432931294.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T16:19:41.851Z","index":1},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780157981848-645355356.png","path":"/uploads/SR-new-service-1780157981833/documents-1780157981848-645355356.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T16:19:41.851Z","index":2}]}
8	NewConnection	Addis Ababa	Pending	2026-05-30 12:46:19.099957	Normal	\N	8	{"fullName":"yilu yilu","phone":"0987878787","city":"Addis Ababa","subCity":"Arada","woreda":"6","houseNumber":"","tariffPlan":"residential-low","documents":[{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780159576747-629203728.png","path":"/uploads/SR-new-service-1780159574921/documents-1780159576747-629203728.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T16:46:16.912Z","index":0},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780159576809-145416250.png","path":"/uploads/SR-new-service-1780159574921/documents-1780159576809-145416250.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T16:46:16.912Z","index":1},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780159576902-205540382.png","path":"/uploads/SR-new-service-1780159574921/documents-1780159576902-205540382.png","size":97940,"type":"image/png","uploadedAt":"2026-05-30T16:46:16.912Z","index":2}]}
9	NewConnection	Addis Ababa	Pending	2026-05-31 00:57:29.766294	Normal	\N	11	{"fullName":"epha ef","phone":"098900000","city":"Addis Ababa","subCity":"Arada","woreda":"2","houseNumber":"","tariffPlan":"residential-low","documents":[{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780203447899-179715834.png","path":"/uploads/SR-new-service-1780203446535/documents-1780203447899-179715834.png","size":97940,"type":"image/png","uploadedAt":"2026-05-31T04:57:27.965Z","index":0},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780203447903-308119832.png","path":"/uploads/SR-new-service-1780203446535/documents-1780203447903-308119832.png","size":97940,"type":"image/png","uploadedAt":"2026-05-31T04:57:27.965Z","index":1},{"name":"Screenshot From 2026-04-20 14-15-04.png","originalName":"Screenshot From 2026-04-20 14-15-04.png","storedName":"documents-1780203447958-973780346.png","path":"/uploads/SR-new-service-1780203446535/documents-1780203447958-973780346.png","size":97940,"type":"image/png","uploadedAt":"2026-05-31T04:57:27.965Z","index":2}]}
\.


--
-- Data for Name: admin_profiles; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.admin_profiles ("profileID", "userID", "firstName", "lastName", "employeeID", language_preference, "canManageUsers", "canConfigureSystem", "canPostNotices", "canAssignTasks", "canValidateDocuments", "canViewReports", dashboard_prefs, created_at) FROM stdin;
\.


--
-- Data for Name: announcement1; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.announcement1 (id, title, content, type, date, created_at, updated_at, priority, is_active, start_at, expires_at, created_by) FROM stdin;
9	gm	m	info	\N	2026-05-29 13:53:07.979176	2026-05-29 13:53:07.979176	3	t	\N	\N	1
10	toto	tol	success	\N	2026-05-30 12:35:57.879148	2026-05-30 12:35:57.879148	3	t	2026-05-30 00:00:00	2026-05-30 23:59:59	1
11	toto	tol	success	\N	2026-05-30 12:36:19.550016	2026-05-30 12:36:19.550016	3	t	2026-05-30 00:00:00	2026-05-30 23:59:59	1
12	toto	tol	success	\N	2026-05-30 12:36:22.735529	2026-05-30 12:36:22.735529	3	t	2026-05-30 00:00:00	2026-05-30 23:59:59	1
13	toto	tol	success	\N	2026-05-30 12:36:23.225592	2026-05-30 12:36:23.225592	3	t	2026-05-30 00:00:00	2026-05-30 23:59:59	1
\.


--
-- Data for Name: business_profiles; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.business_profiles ("profileID", "userID", "organizationName", "organizationType", created_at) FROM stdin;
1	16	rr	ngo	2026-05-31 03:53:12.152433
\.


--
-- Data for Name: customer_profiles; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.customer_profiles ("profileID", "userID", firstname, lastname, "pbNumber", city, woreda, subcity, "housePlotNumber", "nearbyLandmark", created_at) FROM stdin;
1	6	yilkal	bewuketu	\N	Addis Ababa	6	Arada	t5	454	2026-05-29 12:00:25.875616
2	8	yilu	yilu	\N	Addis Ababa	6	Arada	33	33	2026-05-29 13:42:58.668085
3	9	bura	bura	\N	Addis Ababa	6	Arada	22	22	2026-05-30 07:45:34.702923
4	11	epha	ef	\N	Addis Ababa	2	Arada	2332	33	2026-05-31 00:53:37.779395
5	15	neba	a	\N	Addis Ababa	1	Addis Ketema	ttr	cv	2026-05-31 03:49:54.157504
6	16	tle	ee	\N	Addis Ababa	3	Bole	34	34	2026-05-31 03:53:12.152433
\.


--
-- Data for Name: new_connection_requests; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.new_connection_requests (id, service_request_id, ticket_id, user_id, full_name, phone, city, subcity, woreda, house_number, tariff_plan, documents, status, created_at, updated_at) FROM stdin;
1	1	1	8	yilu yilu	0987878787	Addis Ababa	Arada	6		residential-medium	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-04203/documents-1780138610120-950943485.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780138610120-950943485.png", "uploadedAt": "2026-05-30T10:56:50.139Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-04203/documents-1780138610125-292490333.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780138610125-292490333.png", "uploadedAt": "2026-05-30T10:56:50.140Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-04203/documents-1780138610134-717705972.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780138610134-717705972.png", "uploadedAt": "2026-05-30T10:56:50.140Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	pending	2026-05-30 06:56:50.195659-04	2026-05-30 06:56:50.195659-04
2	2	2	8	yilu yilu	0987878787	Addis Ababa	Arada	6		residential-low	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-08517/documents-1780138666791-126499398.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780138666791-126499398.png", "uploadedAt": "2026-05-30T10:57:46.797Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-08517/documents-1780138666793-14563391.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780138666793-14563391.png", "uploadedAt": "2026-05-30T10:57:46.797Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-08517/documents-1780138666796-377484353.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780138666796-377484353.png", "uploadedAt": "2026-05-30T10:57:46.797Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	pending	2026-05-30 06:57:46.831136-04	2026-05-30 06:57:46.831136-04
3	3	3	8	yilu yilu	0987878787	Addis Ababa	Arada	6		residential-low	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-02330/documents-1780139470684-285861321.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780139470684-285861321.png", "uploadedAt": "2026-05-30T11:11:10.693Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-02330/documents-1780139470685-230731335.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780139470685-230731335.png", "uploadedAt": "2026-05-30T11:11:10.693Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-02330/documents-1780139470689-32484350.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780139470689-32484350.png", "uploadedAt": "2026-05-30T11:11:10.693Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	pending	2026-05-30 07:11:10.734199-04	2026-05-30 07:11:10.734199-04
4	4	4	8	yilu yilu	0987878787	Addis Ababa	Arada	6		residential-low	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-03274/documents-1780156263798-559127867.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780156263798-559127867.png", "uploadedAt": "2026-05-30T15:51:05.133Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-03274/documents-1780156264382-76497210.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780156264382-76497210.png", "uploadedAt": "2026-05-30T15:51:05.133Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-03274/documents-1780156264901-113490642.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780156264901-113490642.png", "uploadedAt": "2026-05-30T15:51:05.133Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	pending	2026-05-30 11:51:05.478356-04	2026-05-30 11:51:05.478356-04
5	5	5	8	yilu yilu	0987878787	Addis Ababa	Arada	6		residential-low	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-00494/documents-1780156548597-85468424.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780156548597-85468424.png", "uploadedAt": "2026-05-30T15:55:48.606Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-00494/documents-1780156548601-713524669.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780156548601-713524669.png", "uploadedAt": "2026-05-30T15:55:48.606Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-00494/documents-1780156548603-372528313.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780156548603-372528313.png", "uploadedAt": "2026-05-30T15:55:48.606Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	pending	2026-05-30 11:55:48.672283-04	2026-05-30 11:55:48.672283-04
6	6	6	8	yilu yilu	0987878787	Addis Ababa	Arada	6		residential-low	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780157263701/documents-1780157263829-402098253.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780157263829-402098253.png", "uploadedAt": "2026-05-30T16:07:44.171Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780157263701/documents-1780157263846-527368085.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780157263846-527368085.png", "uploadedAt": "2026-05-30T16:07:44.171Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780157263701/documents-1780157264048-855605391.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780157264048-855605391.png", "uploadedAt": "2026-05-30T16:07:44.171Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	pending	2026-05-30 12:07:46.250543-04	2026-05-30 12:07:46.250543-04
7	7	7	8	yilu yilu	0987878787	Addis Ababa	Arada	6		residential-low	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780157981833/documents-1780157981843-821976139.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780157981843-821976139.png", "uploadedAt": "2026-05-30T16:19:41.851Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780157981833/documents-1780157981845-432931294.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780157981845-432931294.png", "uploadedAt": "2026-05-30T16:19:41.851Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780157981833/documents-1780157981848-645355356.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780157981848-645355356.png", "uploadedAt": "2026-05-30T16:19:41.851Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	pending	2026-05-30 12:19:43.564665-04	2026-05-30 12:19:43.564665-04
8	8	8	8	yilu yilu	0987878787	Addis Ababa	Arada	6		residential-low	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780159574921/documents-1780159576747-629203728.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780159576747-629203728.png", "uploadedAt": "2026-05-30T16:46:16.912Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780159574921/documents-1780159576809-145416250.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780159576809-145416250.png", "uploadedAt": "2026-05-30T16:46:16.912Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780159574921/documents-1780159576902-205540382.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780159576902-205540382.png", "uploadedAt": "2026-05-30T16:46:16.912Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	pending	2026-05-30 12:46:19.099957-04	2026-05-30 12:46:19.099957-04
9	9	9	11	epha ef	098900000	Addis Ababa	Arada	2		residential-low	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780203446535/documents-1780203447899-179715834.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780203447899-179715834.png", "uploadedAt": "2026-05-31T04:57:27.965Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780203446535/documents-1780203447903-308119832.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780203447903-308119832.png", "uploadedAt": "2026-05-31T04:57:27.965Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780203446535/documents-1780203447958-973780346.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780203447958-973780346.png", "uploadedAt": "2026-05-31T04:57:27.965Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	pending	2026-05-31 00:57:29.766294-04	2026-05-31 00:57:29.766294-04
\.


--
-- Data for Name: notifications; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.notifications (id, user_id, type, title, message, is_read, created_at) FROM stdin;
1	2	warning	Test Customer Alert	This is a test notification for customers	f	2026-05-29 11:51:15.271352
2	1	success	happy ED	stay safe	f	2026-05-29 11:56:35.800658
3	2	success	happy ED	stay safe	f	2026-05-29 11:56:35.808106
4	3	success	happy ED	stay safe	f	2026-05-29 11:56:35.815901
5	4	success	happy ED	stay safe	f	2026-05-29 11:56:35.824156
6	5	success	happy ED	stay safe	f	2026-05-29 11:56:35.832343
7	2	warning	Power Outage Alert	Scheduled maintenance on June 1st from 8AM-12PM.	f	2026-05-29 12:32:40.118556
8	6	warning	Power Outage Alert	Scheduled maintenance on June 1st from 8AM-12PM.	f	2026-05-29 12:32:40.183479
9	1	info	yoo	yoo	f	2026-05-29 12:35:20.042741
12	4	info	yoo	yoo	f	2026-05-29 12:35:20.066544
13	5	info	yoo	yoo	f	2026-05-29 12:35:20.074508
15	7	info	yoo	yoo	f	2026-05-29 12:35:20.09119
11	3	info	yoo	yoo	t	2026-05-29 12:35:20.057795
14	6	info	yoo	yoo	t	2026-05-29 12:35:20.083137
10	2	info	yoo	yoo	t	2026-05-29 12:35:20.049858
16	1	info	g	g	f	2026-05-29 13:07:59.657833
17	2	info	g	g	f	2026-05-29 13:07:59.687008
18	3	info	g	g	f	2026-05-29 13:07:59.695751
19	4	info	g	g	f	2026-05-29 13:07:59.704177
20	5	info	g	g	f	2026-05-29 13:07:59.712437
21	7	info	g	g	f	2026-05-29 13:07:59.720815
22	6	info	g	g	f	2026-05-29 13:07:59.729104
23	1	success	now	dtop	f	2026-05-29 13:44:10.329562
24	2	success	now	dtop	f	2026-05-29 13:44:10.440004
25	3	success	now	dtop	f	2026-05-29 13:44:10.454424
26	4	success	now	dtop	f	2026-05-29 13:44:10.461649
27	5	success	now	dtop	f	2026-05-29 13:44:10.469862
28	7	success	now	dtop	f	2026-05-29 13:44:10.478223
29	6	success	now	dtop	f	2026-05-29 13:44:10.486623
31	1	info	gm	m	f	2026-05-29 13:53:08.059792
32	2	info	gm	m	f	2026-05-29 13:53:08.067458
33	3	info	gm	m	f	2026-05-29 13:53:09.790572
34	4	info	gm	m	f	2026-05-29 13:53:10.860164
35	5	info	gm	m	f	2026-05-29 13:53:10.86864
36	7	info	gm	m	f	2026-05-29 13:53:10.876511
37	6	info	gm	m	f	2026-05-29 13:53:10.884825
40	3	info	New Request	New service request OUT-2026-87377 submitted.	f	2026-05-30 06:22:27.899311
41	3	info	New Request	New service request OUT-2026-17555 submitted.	f	2026-05-30 06:22:27.901292
42	3	info	New Request	New service request OUT-2026-19817 submitted.	f	2026-05-30 06:22:27.955063
43	3	info	New Request	New service request OUT-2026-82071 submitted.	f	2026-05-30 06:22:27.899986
44	3	info	New Request	New service request OUT-2026-53245 submitted.	f	2026-05-30 06:22:27.898247
45	3	info	New Request	New service request OUT-2026-89092 submitted.	f	2026-05-30 06:22:27.900808
46	3	info	New Request	New service request OUT-2026-49933 submitted.	f	2026-05-30 06:22:27.899708
39	3	info	New Request	New service request OUT-2026-79004 submitted.	f	2026-05-30 06:22:27.899325
54	8	success	Request Submitted	Your request OUT-2026-19817 has been submitted successfully.	f	2026-05-30 06:22:28.04116
55	3	info	New Request	New service request OUT-2026-03627 submitted.	f	2026-05-30 06:22:31.428889
56	8	success	Request Submitted	Your request OUT-2026-03627 has been submitted successfully.	f	2026-05-30 06:22:31.485923
57	3	info	New Request	New service request OUT-2026-65907 submitted.	f	2026-05-30 06:34:56.089554
58	6	info	New Request	New service request OUT-2026-65907 submitted.	f	2026-05-30 06:34:56.100208
59	8	success	Request Submitted	Your request OUT-2026-65907 has been submitted successfully.	f	2026-05-30 06:34:56.109884
60	8	success	Request Approved	Your request OUT-2026-65907 has been approved. Payment required.	f	2026-05-30 06:41:06.284691
61	8	success	Request Approved	Your request OUT-2026-03627 has been approved. Payment required.	f	2026-05-30 06:44:14.865787
62	3	info	New Request	New service request SRV-2024-05795 submitted.	f	2026-05-30 07:11:53.145266
63	6	info	New Request	New service request SRV-2024-05795 submitted.	f	2026-05-30 07:11:53.150382
64	8	success	Request Submitted	Your request SRV-2024-05795 has been submitted successfully.	f	2026-05-30 07:11:53.159657
65	3	info	New Request	New service request SRV-2024-00045 submitted.	f	2026-05-30 07:13:44.094006
66	6	info	New Request	New service request SRV-2024-00045 submitted.	f	2026-05-30 07:13:44.122879
67	8	success	Request Submitted	Your request SRV-2024-00045 has been submitted successfully.	f	2026-05-30 07:13:44.166248
68	3	info	New Request	New service request SRV-2024-04492 submitted.	f	2026-05-30 07:14:32.332752
69	6	info	New Request	New service request SRV-2024-04492 submitted.	f	2026-05-30 07:14:32.375751
70	8	success	Request Submitted	Your request SRV-2024-04492 has been submitted successfully.	f	2026-05-30 07:14:32.384739
71	3	info	New Request	New service request SRV-2024-03965 submitted.	f	2026-05-30 07:15:11.772113
72	6	info	New Request	New service request SRV-2024-03965 submitted.	f	2026-05-30 07:15:11.779798
73	8	success	Request Submitted	Your request SRV-2024-03965 has been submitted successfully.	f	2026-05-30 07:15:11.787737
74	8	success	Request Approved	Your request SRV-2024-03965 has been approved. Payment required.	f	2026-05-30 07:18:59.016804
75	8	success	Request Approved	Your request SRV-2024-03965 has been approved. Payment required.	f	2026-05-30 07:19:13.660593
76	8	success	Request Approved	Your request SRV-2024-03965 has been approved. Payment required.	f	2026-05-30 07:19:14.534442
77	8	success	Request Approved	Your request SRV-2024-03965 has been approved. Payment required.	f	2026-05-30 07:19:19.944619
78	8	success	Request Approved	Your request SRV-2024-03965 has been approved. Payment required.	f	2026-05-30 07:19:20.035792
79	8	success	Request Approved	Your request SRV-2024-03965 has been approved. Payment required.	f	2026-05-30 07:19:20.533423
80	8	success	Request Approved	Your request SRV-2024-03965 has been approved. Payment required.	f	2026-05-30 07:19:20.674933
81	8	success	Request Approved	Your request SRV-2024-03965 has been approved. Payment required.	f	2026-05-30 07:19:20.841731
53	8	success	Request Submitted	Your request OUT-2026-53245 has been submitted successfully.	t	2026-05-30 06:22:28.040685
52	8	success	Request Submitted	Your request OUT-2026-89092 has been submitted successfully.	t	2026-05-30 06:22:28.039866
159	7	success	toto	tol	f	2026-05-30 12:38:01.312066
160	8	success	toto	tol	f	2026-05-30 12:38:01.362217
161	6	success	toto	tol	f	2026-05-30 12:38:02.529633
162	9	success	toto	tol	f	2026-05-30 12:38:03.96988
163	10	success	toto	tol	f	2026-05-30 12:38:03.978636
164	6	success	toto	tol	f	2026-05-30 12:38:23.451754
165	9	success	toto	tol	f	2026-05-30 12:38:24.579379
166	10	success	toto	tol	f	2026-05-30 12:38:24.596729
167	6	success	toto	tol	f	2026-05-30 12:38:27.696025
168	9	success	toto	tol	f	2026-05-30 12:38:29.480628
169	10	success	toto	tol	f	2026-05-30 12:38:29.555577
82	8	success	Request Approved	Your request SRV-2024-03965 has been approved. Payment required.	f	2026-05-30 07:19:21.191994
83	3	info	New Request	New service request OUT-2026-17531 submitted.	f	2026-05-30 07:38:07.84803
84	6	info	New Request	New service request OUT-2026-17531 submitted.	f	2026-05-30 07:38:07.859356
85	8	success	Request Submitted	Your request OUT-2026-17531 has been submitted successfully.	f	2026-05-30 07:38:07.868619
86	8	success	Request Approved	Your request OUT-2026-17531 has been approved. Payment required.	f	2026-05-30 07:41:01.289098
87	9	info	New Task Assigned	You have been assigned to task SRV-2024-04492.	f	2026-05-30 08:04:48.944666
88	8	info	Technician Assigned	A technician has been assigned to your request SRV-2024-04492.	f	2026-05-30 08:04:48.996396
89	3	info	New Request	New service request OUT-2026-07005 submitted.	f	2026-05-30 08:34:38.642542
90	6	info	New Request	New service request OUT-2026-07005 submitted.	f	2026-05-30 08:34:38.654322
91	8	success	Request Submitted	Your request OUT-2026-07005 has been submitted successfully.	f	2026-05-30 08:34:38.662549
92	8	success	Request Approved	Your request OUT-2026-07005 has been approved. Payment required.	f	2026-05-30 08:37:25.205821
94	8	info	Technician Assigned	A technician has been assigned to your request OUT-2026-03627.	f	2026-05-30 08:38:24.167133
93	9	info	New Task Assigned	You have been assigned to task OUT-2026-03627.	t	2026-05-30 08:38:24.126313
95	8	success	Request Approved	Your request OUT-2026-19817 has been approved. Payment required.	f	2026-05-30 09:25:48.312054
96	8	success	Request Approved	Your request OUT-2026-49933 has been approved. Payment required.	f	2026-05-30 09:32:30.565318
97	9	info	New Task Assigned	You have been assigned to task OUT-2026-49933.	f	2026-05-30 09:33:00.157127
98	8	info	Technician Assigned	A technician has been assigned to your request OUT-2026-49933.	f	2026-05-30 09:33:00.165121
99	8	success	Request Completed	Your request SRV-2024-04492 has been completed.	f	2026-05-30 10:07:42.553976
100	8	success	Request Approved	Your request SRV-2024-05795 has been approved. Payment required.	f	2026-05-30 10:41:36.229018
101	9	info	New Task Assigned	You have been assigned to task SRV-2024-00045.	f	2026-05-30 10:42:33.604722
102	8	info	Technician Assigned	A technician has been assigned to your request SRV-2024-00045.	f	2026-05-30 10:42:33.648555
103	3	info	New Request	New service request OUT-2026-27188 submitted.	f	2026-05-30 10:51:57.778626
104	6	info	New Request	New service request OUT-2026-27188 submitted.	f	2026-05-30 10:51:57.801405
105	8	success	Request Submitted	Your request OUT-2026-27188 has been submitted successfully.	f	2026-05-30 10:51:57.811468
106	8	success	Request Approved	Your request OUT-2026-27188 has been approved. Payment required.	f	2026-05-30 10:53:36.760142
107	9	info	New Task Assigned	You have been assigned to task OUT-2026-27188.	f	2026-05-30 10:54:41.102095
108	8	info	Technician Assigned	A technician has been assigned to your request OUT-2026-27188.	f	2026-05-30 10:54:41.144027
109	3	info	New Request	New service request SRV-2024-03354 submitted.	f	2026-05-30 11:56:19.087066
110	6	info	New Request	New service request SRV-2024-03354 submitted.	f	2026-05-30 11:56:19.137288
111	8	success	Request Submitted	Your request SRV-2024-03354 has been submitted successfully.	f	2026-05-30 11:56:19.146641
112	3	info	New Request	New service request SRV-2024-00547 submitted.	f	2026-05-30 11:57:37.86253
113	6	info	New Request	New service request SRV-2024-00547 submitted.	f	2026-05-30 11:57:37.900219
114	8	success	Request Submitted	Your request SRV-2024-00547 has been submitted successfully.	f	2026-05-30 11:57:37.909777
115	3	info	New Request	New service request SR-new-service-1780157263701 submitted.	f	2026-05-30 12:07:44.565106
116	6	info	New Request	New service request SR-new-service-1780157263701 submitted.	f	2026-05-30 12:07:44.638749
117	8	success	Request Submitted	Your request SR-new-service-1780157263701 has been submitted successfully.	f	2026-05-30 12:07:44.665595
118	9	info	New Task Assigned	You have been assigned to task SR-new-service-1780157263701.	f	2026-05-30 12:09:40.61484
119	8	info	Technician Assigned	A technician has been assigned to your request SR-new-service-1780157263701.	f	2026-05-30 12:09:40.664372
120	7	info	New Task Assigned	You have been assigned to task SRV-2024-00547.	f	2026-05-30 12:10:06.683265
121	8	info	Technician Assigned	A technician has been assigned to your request SRV-2024-00547.	f	2026-05-30 12:10:06.734251
122	7	info	New Task Assigned	You have been assigned to task SRV-2024-03354.	f	2026-05-30 12:17:32.290099
123	8	info	Technician Assigned	A technician has been assigned to your request SRV-2024-03354.	f	2026-05-30 12:17:32.323448
124	3	info	New Request	New service request SR-new-service-1780157981833 submitted.	f	2026-05-30 12:19:42.115107
125	6	info	New Request	New service request SR-new-service-1780157981833 submitted.	f	2026-05-30 12:19:42.170367
126	8	success	Request Submitted	Your request SR-new-service-1780157981833 has been submitted successfully.	f	2026-05-30 12:19:42.229309
127	7	info	New Task Assigned	You have been assigned to task SR-new-service-1780157981833.	f	2026-05-30 12:22:11.879443
128	8	info	Technician Assigned	A technician has been assigned to your request SR-new-service-1780157981833.	f	2026-05-30 12:22:11.929709
129	8	success	Request Approved	Your request SR-new-service-1780157981833 has been approved. Payment required.	f	2026-05-30 12:31:17.266235
130	1	success	toto	tol	f	2026-05-30 12:35:57.922218
131	2	success	toto	tol	f	2026-05-30 12:35:57.971286
132	1	success	toto	tol	f	2026-05-30 12:36:19.56856
133	2	success	toto	tol	f	2026-05-30 12:36:19.572491
134	3	success	toto	tol	f	2026-05-30 12:36:20.849585
135	4	success	toto	tol	f	2026-05-30 12:36:22.184342
136	5	success	toto	tol	f	2026-05-30 12:36:22.206594
137	7	success	toto	tol	f	2026-05-30 12:36:22.214812
138	8	success	toto	tol	f	2026-05-30 12:36:22.223173
139	1	success	toto	tol	f	2026-05-30 12:36:22.866016
140	2	success	toto	tol	f	2026-05-30 12:36:22.873124
141	1	success	toto	tol	f	2026-05-30 12:36:23.51608
142	2	success	toto	tol	f	2026-05-30 12:36:23.523262
143	3	success	toto	tol	f	2026-05-30 12:36:24.377431
144	3	success	toto	tol	f	2026-05-30 12:36:24.782084
145	4	success	toto	tol	f	2026-05-30 12:36:26.173359
146	4	success	toto	tol	f	2026-05-30 12:36:26.194474
147	5	success	toto	tol	f	2026-05-30 12:36:26.215143
148	5	success	toto	tol	f	2026-05-30 12:36:26.223494
149	7	success	toto	tol	f	2026-05-30 12:36:26.231858
150	7	success	toto	tol	f	2026-05-30 12:36:26.240245
151	8	success	toto	tol	f	2026-05-30 12:36:26.248488
152	8	success	toto	tol	f	2026-05-30 12:36:26.256826
153	6	success	toto	tol	f	2026-05-30 12:36:27.570842
154	9	success	toto	tol	f	2026-05-30 12:36:28.848633
155	10	success	toto	tol	f	2026-05-30 12:36:28.856799
156	3	success	toto	tol	f	2026-05-30 12:37:59.501791
157	4	success	toto	tol	f	2026-05-30 12:38:01.283808
158	5	success	toto	tol	f	2026-05-30 12:38:01.303662
170	3	info	New Request	New service request SR-new-service-1780159574921 submitted.	f	2026-05-30 12:46:17.317547
171	6	info	New Request	New service request SR-new-service-1780159574921 submitted.	f	2026-05-30 12:46:17.337469
172	8	success	Request Submitted	Your request SR-new-service-1780159574921 has been submitted successfully.	f	2026-05-30 12:46:17.349314
173	8	success	Request Approved	Your request SR-new-service-1780159574921 has been approved. Payment required.	f	2026-05-30 12:48:17.478856
174	9	info	New Task Assigned	You have been assigned to task SR-new-service-1780159574921.	f	2026-05-30 12:48:53.43035
175	8	info	Technician Assigned	A technician has been assigned to your request SR-new-service-1780159574921.	f	2026-05-30 12:48:53.480072
176	3	info	New Request	New service request OUT-2026-19498 submitted.	f	2026-05-31 00:56:25.627583
177	6	info	New Request	New service request OUT-2026-19498 submitted.	f	2026-05-31 00:56:25.698545
178	11	success	Request Submitted	Your request OUT-2026-19498 has been submitted successfully.	f	2026-05-31 00:56:25.708753
179	3	info	New Request	New service request SR-new-service-1780203446535 submitted.	f	2026-05-31 00:57:28.185247
180	6	info	New Request	New service request SR-new-service-1780203446535 submitted.	f	2026-05-31 00:57:28.260298
181	11	success	Request Submitted	Your request SR-new-service-1780203446535 has been submitted successfully.	f	2026-05-31 00:57:28.320231
182	11	success	Request Approved	Your request OUT-2026-19498 has been approved. Payment required.	f	2026-05-31 00:59:15.164925
183	9	info	New Task Assigned	You have been assigned to task OUT-2026-19498.	f	2026-05-31 01:00:13.220872
184	11	info	Technician Assigned	A technician has been assigned to your request OUT-2026-19498.	f	2026-05-31 01:00:13.304233
185	11	success	Request Approved	Your request SR-new-service-1780203446535 has been approved. Payment required.	f	2026-05-31 01:00:57.442592
186	9	info	New Task Assigned	You have been assigned to task SR-new-service-1780203446535.	f	2026-05-31 01:01:39.360974
187	11	info	Technician Assigned	A technician has been assigned to your request SR-new-service-1780203446535.	f	2026-05-31 01:01:39.42623
188	11	success	Request Completed	Your request OUT-2026-19498 has been completed.	f	2026-05-31 01:04:31.152116
189	11	success	Request Completed	Your request OUT-2026-19498 has been completed.	f	2026-05-31 01:04:33.767362
190	3	info	New Request	New service request SRV-2024-04325 submitted.	f	2026-05-31 02:57:10.713914
191	6	info	New Request	New service request SRV-2024-04325 submitted.	f	2026-05-31 02:57:10.754884
192	12	info	New Request	New service request SRV-2024-04325 submitted.	f	2026-05-31 02:57:10.812148
193	8	success	Request Submitted	Your request SRV-2024-04325 has been submitted successfully.	f	2026-05-31 02:57:10.82481
194	8	success	Request Submitted	Your request SRV-2024-04810 has been submitted successfully.	f	2026-05-31 03:23:58.389467
195	3	info	New Request	New service request SRV-2024-04810 submitted.	f	2026-05-31 03:23:58.391411
196	6	info	New Request	New service request SRV-2024-04810 submitted.	f	2026-05-31 03:23:58.491197
197	12	info	New Request	New service request SRV-2024-04810 submitted.	f	2026-05-31 03:23:58.490936
198	11	success	Request Completed	Your request SR-new-service-1780203446535 has been completed.	f	2026-05-31 03:25:08.318753
199	3	info	New Request	New service request OUT-2026-38949 submitted.	f	2026-05-31 04:00:08.958073
200	6	info	New Request	New service request OUT-2026-38949 submitted.	f	2026-05-31 04:00:08.988929
201	16	success	Request Submitted	Your request OUT-2026-38949 has been submitted successfully.	f	2026-05-31 04:00:08.99087
202	12	info	New Request	New service request OUT-2026-38949 submitted.	f	2026-05-31 04:00:08.999777
203	16	success	Request Approved	Your request OUT-2026-38949 has been approved. Payment required.	f	2026-05-31 04:01:15.413673
204	9	info	New Task Assigned	You have been assigned to task OUT-2026-38949.	f	2026-05-31 04:03:09.361934
205	16	info	Technician Assigned	A technician has been assigned to your request OUT-2026-38949.	f	2026-05-31 04:03:09.3748
\.


--
-- Data for Name: outages; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.outages (id, location, coordinates, outage_type, reason, description, estimated_affected, urgency, status, reported_by, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: payments; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.payments (id, service_request_id, bp_number, service_type, amount, currency, payment_method, fee_breakdown, total_amount, due_date, status, transaction_reference, receipt_path, paid_at, created_at, updated_at) FROM stdin;
1	10	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-10-1780137666220	\N	\N	2026-05-30 06:41:06.220707	2026-05-30 06:41:06.220707
2	9	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-9-1780137854854	\N	\N	2026-05-30 06:44:14.855397	2026-05-30 06:44:14.855397
3	10	\N	\N	21.00	ETB	Chapa	\N	21.00	\N	pending	SR-10-1780137924133	\N	\N	2026-05-30 06:45:24.149685	2026-05-30 06:45:24.149685
4	10	\N	\N	33.00	ETB	Chapa	\N	33.00	\N	pending	SR-10-1780138339894	\N	\N	2026-05-30 06:52:19.91051	2026-05-30 06:52:19.91051
5	15	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-15-1780139939006	\N	\N	2026-05-30 07:18:59.007269	2026-05-30 07:18:59.007269
6	15	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-15-1780139953599	\N	\N	2026-05-30 07:19:13.599766	2026-05-30 07:19:13.599766
7	15	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-15-1780139954524	\N	\N	2026-05-30 07:19:14.52524	2026-05-30 07:19:14.52524
8	15	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-15-1780139959808	\N	\N	2026-05-30 07:19:19.809415	2026-05-30 07:19:19.809415
9	15	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-15-1780139959943	\N	\N	2026-05-30 07:19:19.94413	2026-05-30 07:19:19.94413
10	15	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-15-1780139960491	\N	\N	2026-05-30 07:19:20.491376	2026-05-30 07:19:20.491376
11	15	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-15-1780139960666	\N	\N	2026-05-30 07:19:20.666336	2026-05-30 07:19:20.666336
12	15	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-15-1780139960832	\N	\N	2026-05-30 07:19:20.832966	2026-05-30 07:19:20.832966
13	15	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-15-1780139961175	\N	\N	2026-05-30 07:19:21.175976	2026-05-30 07:19:21.175976
14	15	\N	\N	34.00	ETB	Chapa	\N	34.00	\N	pending	SR-15-1780141177108	\N	\N	2026-05-30 07:39:37.131018	2026-05-30 07:39:37.131018
15	16	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-16-1780141261205	\N	\N	2026-05-30 07:41:01.206162	2026-05-30 07:41:01.206162
16	17	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-17-1780144645159	\N	\N	2026-05-30 08:37:25.160016	2026-05-30 08:37:25.160016
17	8	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-8-1780147548164	\N	\N	2026-05-30 09:25:48.192717	2026-05-30 09:25:48.192717
18	7	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-7-1780147950511	\N	\N	2026-05-30 09:32:30.538434	2026-05-30 09:32:30.538434
19	12	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-12-1780152096137	\N	\N	2026-05-30 10:41:36.137818	2026-05-30 10:41:36.137818
20	18	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-18-1780152816698	\N	\N	2026-05-30 10:53:36.698905	2026-05-30 10:53:36.698905
21	23	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-23-1780158677157	\N	\N	2026-05-30 12:31:17.157467	2026-05-30 12:31:17.157467
22	24	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-24-1780159697469	\N	\N	2026-05-30 12:48:17.46956	2026-05-30 12:48:17.46956
23	25	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-25-1780203554741	\N	\N	2026-05-31 00:59:14.780136	2026-05-31 00:59:14.780136
24	26	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-26-1780203657410	\N	\N	2026-05-31 01:00:57.412032	2026-05-31 01:00:57.412032
25	23	\N	\N	45.00	ETB	Chapa	\N	45.00	\N	pending	SR-23-1780204148203	\N	\N	2026-05-31 01:09:09.134866	2026-05-31 01:09:09.134866
26	29	\N	\N	0.00	ETB	Chapa	\N	0.00	\N	pending	SR-29-1780214475134	\N	\N	2026-05-31 04:01:15.135226	2026-05-31 04:01:15.135226
\.


--
-- Data for Name: relocation_requests; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.relocation_requests (id, service_request_id, ticket_id, user_id, new_subcity, new_house_plot_number, new_woreda, nearby_landmark, relocation_reason, supporting_documents, documents, status, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: service_requests; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.service_requests (id, ticket_id, service_type, full_name, phone, city, woreda, kebele, house_plot_number, nearby_landmark, full_address, documents, status, priority, assigned_to, supervisor_notes, created_by, pb_number, payment_required, invoice_amount, payment_status, payment_due_date, created_at, updated_at) FROM stdin;
1	OUT-2026-17555	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	Webe Berha, Giorgis, Addis Ababa, Arada, Addis Ababa, 0251, Ethiopia	[]	pending	medium	\N	\N	8	\N	f	\N	unpaid	\N	2026-05-30 06:22:27.547756	2026-05-30 06:22:27.547756
6	OUT-2026-53245	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	Webe Berha, Giorgis, Addis Ababa, Arada, Addis Ababa, 0251, Ethiopia	[]	pending	medium	\N	\N	8	\N	f	\N	unpaid	\N	2026-05-30 06:22:27.497659	2026-05-30 06:22:27.497659
4	OUT-2026-87377	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	Webe Berha, Giorgis, Addis Ababa, Arada, Addis Ababa, 0251, Ethiopia	[]	pending	medium	\N	\N	8	\N	f	\N	unpaid	\N	2026-05-30 06:22:27.509298	2026-05-30 06:22:27.509298
5	OUT-2026-79004	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	Webe Berha, Giorgis, Addis Ababa, Arada, Addis Ababa, 0251, Ethiopia	[]	pending	medium	\N	\N	8	\N	f	\N	unpaid	\N	2026-05-30 06:22:27.506253	2026-05-30 06:22:27.506253
3	OUT-2026-82071	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	Webe Berha, Giorgis, Addis Ababa, Arada, Addis Ababa, 0251, Ethiopia	[]	pending	medium	\N	\N	8	\N	f	\N	unpaid	\N	2026-05-30 06:22:27.51367	2026-05-30 06:22:27.51367
2	OUT-2026-89092	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	Webe Berha, Giorgis, Addis Ababa, Arada, Addis Ababa, 0251, Ethiopia	[]	pending	medium	\N	\N	8	\N	f	\N	unpaid	\N	2026-05-30 06:22:27.511979	2026-05-30 06:22:27.511979
10	OUT-2026-65907	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	Colsen Street, Aroge Kera, Piassa (piazza), Addis Ababa, Arada, Addis Ababa, 1415, Ethiopia	[]	approved	medium	\N	Document approved by supervisor	8	\N	t	\N	pending	\N	2026-05-30 06:34:56.04491	2026-05-30 06:41:05.657975
8	OUT-2026-19817	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	Webe Berha, Giorgis, Addis Ababa, Arada, Addis Ababa, 0251, Ethiopia	[]	approved	medium	\N	Document approved by supervisor	8	\N	t	\N	pending	\N	2026-05-30 06:22:27.910863	2026-05-30 09:25:48.055437
7	OUT-2026-49933	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	Webe Berha, Giorgis, Addis Ababa, Arada, Addis Ababa, 0251, Ethiopia	[]	assigned	medium	9	Outage report approved by supervisor	8	\N	t	\N	pending	\N	2026-05-30 06:22:27.710994	2026-05-30 09:32:59.792767
9	OUT-2026-03627	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	Webe Berha, Giorgis, Addis Ababa, Arada, Addis Ababa, 0251, Ethiopia	[]	in_progress	medium	9	Document approved by supervisor	8	\N	t	\N	pending	\N	2026-05-30 06:22:31.375796	2026-05-30 09:35:10.685505
14	SRV-2024-04492	tariff-change	yilu yilu	0987878787	\N	\N	\N	\N	\N	Addis Ababa	[]	completed	medium	9	\N	8	\N	f	\N	unpaid	\N	2026-05-30 07:14:32.230238	2026-05-30 10:07:42.347604
12	SRV-2024-05795	relocation	yilu yilu	Unknown	\N	\N	\N	\N	\N	Addis Ababa, arada	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-05795/documents-1780139512411-665743661.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780139512411-665743661.png", "uploadedAt": "2026-05-30T11:11:52.418Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	approved	medium	\N	Document approved by supervisor	8	\N	t	\N	pending	\N	2026-05-30 07:11:53.086497	2026-05-30 10:41:35.209346
13	SRV-2024-00045	name-change	yoli	0987878787	\N	\N	\N	\N	\N	Addis Ababa	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-00045/documents-1780139622526-521183862.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780139622526-521183862.png", "uploadedAt": "2026-05-30T11:13:42.529Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	assigned	medium	9	\N	8	32	f	\N	unpaid	\N	2026-05-30 07:13:43.983878	2026-05-30 10:42:33.423625
15	SRV-2024-03965	meter-separation	yilu yilu	0987878787	\N	\N	\N	\N	\N	Addis Ababa, ada, 33, 33	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-03965/documents-1780139711687-951611444.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780139711687-951611444.png", "uploadedAt": "2026-05-30T11:15:11.695Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-03965/documents-1780139711689-804485565.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780139711689-804485565.png", "uploadedAt": "2026-05-30T11:15:11.695Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-03965/documents-1780139711691-523697701.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780139711691-523697701.png", "uploadedAt": "2026-05-30T11:15:11.695Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	approved	medium	\N	Document approved by supervisor	8	232	t	\N	pending	\N	2026-05-30 07:15:11.732166	2026-05-30 07:19:21.003599
16	OUT-2026-17531	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	Central Statistics Agency, General Wingate Street, Aroge Kera, Piassa (piazza), Addis Ababa, Arada, Addis Ababa, 1415, Ethiopia	[]	approved	medium	\N	Document approved by supervisor	8	\N	t	\N	pending	\N	2026-05-30 07:38:07.801216	2026-05-30 07:40:59.877837
17	OUT-2026-07005	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	General Wingate Street, Eri Bekentu, Arat Kilo, Addis Ababa, Arada, Addis Ababa, 1415, Ethiopia	[]	approved	medium	\N	Document approved by supervisor	8	\N	t	\N	pending	\N	2026-05-30 08:34:38.503945	2026-05-30 08:37:22.203778
21	SRV-2024-00547	meter-separation	yilu yilu	0987878787	\N	\N	\N	\N	\N	Addis Ababa, rr, rr, 34	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-00547/documents-1780156655948-472237045.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780156655948-472237045.png", "uploadedAt": "2026-05-30T15:57:37.773Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-00547/documents-1780156655951-745830863.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780156655951-745830863.png", "uploadedAt": "2026-05-30T15:57:37.773Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-00547/documents-1780156657757-229295491.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780156657757-229295491.png", "uploadedAt": "2026-05-30T15:57:37.773Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	assigned	medium	7	\N	8	re34	f	\N	unpaid	\N	2026-05-30 11:57:37.820379	2026-05-30 12:10:05.925373
18	OUT-2026-27188	outage	yilu yilu	Unknown	Addis Ababa	\N	\N	\N	\N	Aroge Kera, Piassa (piazza), Addis Ababa, Arada, Addis Ababa, 1415, Ethiopia	[]	in_progress	medium	9	Technician Update: Waiting for Parts	8	\N	t	\N	pending	\N	2026-05-30 10:51:57.576307	2026-05-30 10:56:03.50308
22	SR-new-service-1780157263701	new-service	yilu yilu	0987878787	Addis Ababa	6	Arada	\N	\N	Addis Ababa, Arada, 6	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780157263701/documents-1780157263829-402098253.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780157263829-402098253.png", "uploadedAt": "2026-05-30T16:07:44.171Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780157263701/documents-1780157263846-527368085.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780157263846-527368085.png", "uploadedAt": "2026-05-30T16:07:44.171Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780157263701/documents-1780157264048-855605391.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780157264048-855605391.png", "uploadedAt": "2026-05-30T16:07:44.171Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	assigned	medium	9	\N	8	\N	f	\N	unpaid	\N	2026-05-30 12:07:44.483832	2026-05-30 12:09:40.531023
20	SRV-2024-03354	relocation	yilu yilu	Unknown	\N	\N	\N	\N	\N	Addis Ababa, kk	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SRV-2024-03354/documents-1780156578911-450234366.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780156578911-450234366.png", "uploadedAt": "2026-05-30T15:56:18.913Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	assigned	medium	7	\N	8	\N	f	\N	unpaid	\N	2026-05-30 11:56:18.974068	2026-05-30 12:17:32.062235
23	SR-new-service-1780157981833	new-service	yilu yilu	0987878787	Addis Ababa	6	Arada	\N	\N	Addis Ababa, Arada, 6	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780157981833/documents-1780157981843-821976139.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780157981843-821976139.png", "uploadedAt": "2026-05-30T16:19:41.851Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780157981833/documents-1780157981845-432931294.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780157981845-432931294.png", "uploadedAt": "2026-05-30T16:19:41.851Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780157981833/documents-1780157981848-645355356.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780157981848-645355356.png", "uploadedAt": "2026-05-30T16:19:41.851Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	approved	medium	7	Document approved by supervisor	8	\N	t	\N	pending	\N	2026-05-30 12:19:41.887678	2026-05-30 12:31:17.043028
24	SR-new-service-1780159574921	new-service	yilu yilu	0987878787	Addis Ababa	6	Arada	\N	\N	Addis Ababa, Arada, 6	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780159574921/documents-1780159576747-629203728.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780159576747-629203728.png", "uploadedAt": "2026-05-30T16:46:16.912Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780159574921/documents-1780159576809-145416250.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780159576809-145416250.png", "uploadedAt": "2026-05-30T16:46:16.912Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780159574921/documents-1780159576902-205540382.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780159576902-205540382.png", "uploadedAt": "2026-05-30T16:46:16.912Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	in_progress	medium	9	Technician Update: Waiting for Parts	8	\N	t	\N	pending	\N	2026-05-30 12:46:17.110696	2026-05-30 12:50:49.427924
25	OUT-2026-19498	outage	epha ef	Unknown	Addis Ababa	\N	\N	\N	\N	Dej. Hailesilassie Av. / Tunisia Av., Giorgis area 3, Giorgis, Addis Ababa, Arada, Addis Ababa, 3578, Ethiopia	[]	completed	medium	9	Technician Update: Completed Successfully	11	\N	t	\N	pending	\N	2026-05-31 00:56:25.37573	2026-05-31 01:04:31.963761
27	SRV-2024-04325	tariff-change	yilu yilu	0987878787	\N	\N	\N	\N	\N	Addis Ababa	[]	pending	medium	\N	\N	8	\N	f	\N	unpaid	\N	2026-05-31 02:57:09.884915	2026-05-31 02:57:09.884915
28	SRV-2024-04810	tariff-change	yilu yilu	0987878787	\N	\N	\N	\N	\N	Addis Ababa	[]	pending	medium	\N	\N	8	\N	f	\N	unpaid	\N	2026-05-31 03:23:58.165944	2026-05-31 03:23:58.165944
26	SR-new-service-1780203446535	new-service	epha ef	098900000	Addis Ababa	2	Arada	\N	\N	Addis Ababa, Arada, 2	[{"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780203446535/documents-1780203447899-179715834.png", "size": 97940, "type": "image/png", "index": 0, "storedName": "documents-1780203447899-179715834.png", "uploadedAt": "2026-05-31T04:57:27.965Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780203446535/documents-1780203447903-308119832.png", "size": 97940, "type": "image/png", "index": 1, "storedName": "documents-1780203447903-308119832.png", "uploadedAt": "2026-05-31T04:57:27.965Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}, {"name": "Screenshot From 2026-04-20 14-15-04.png", "path": "/uploads/SR-new-service-1780203446535/documents-1780203447958-973780346.png", "size": 97940, "type": "image/png", "index": 2, "storedName": "documents-1780203447958-973780346.png", "uploadedAt": "2026-05-31T04:57:27.965Z", "originalName": "Screenshot From 2026-04-20 14-15-04.png"}]	completed	medium	9	Technician Update: Completed Successfully	11	\N	t	\N	pending	\N	2026-05-31 00:57:28.04638	2026-05-31 03:25:06.060512
29	OUT-2026-38949	outage	tle ee	Unknown	Addis Ababa	\N	\N	\N	\N	Adwa Victory Memorial, Dejazemach Belay Zeleke Street, Doro Manekiya, Giorgis, Addis Ababa, Arada, Addis Ababa, 3578, Ethiopia	[]	assigned	high	9	Outage report approved by supervisor	16	\N	t	\N	pending	\N	2026-05-31 04:00:08.846834	2026-05-31 04:03:08.223157
\.


--
-- Data for Name: supervisor_profiles; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.supervisor_profiles ("profileID", "userID", "firstName", "lastName", "employeeID", "phoneNumber", "workZones", schedule, region, district, "teamSize", "canAssignTasks", "canValidateDocuments", created_at) FROM stdin;
1	7	abebee	abebee	SUP-900	0999999	{Arada}	{"end": "17:00", "days": ["Mon", "Tue", "Wed", "Thu", "Fri"], "start": "08:00"}	\N	\N	0	f	f	2026-05-29 12:05:52.64654
2	12	tema	tema	SUP-177	09090909	{"Addis Ketema","Akaky Kaliti",Arada}	{"end": "17:00", "days": ["Tue", "Wed", "Thu", "Fri"], "start": "08:00"}	\N	\N	0	f	f	2026-05-31 01:36:31.697962
\.


--
-- Data for Name: technician_profiles; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.technician_profiles ("profileID", "userID", "firstName", "lastName", "employeeID", "phoneNumber", "workZones", schedule, specialization, "isAvailable", "assignedRegion", created_at) FROM stdin;
1	5	abebe	kebede	TECH-966	0986813580	{Arada}	{"end": "17:00", "days": ["Mon", "Tue", "Wed", "Thu", "Fri"], "start": "08:00"}	\N	t	\N	2026-05-29 11:20:08.560327
2	10	babebeee	ae	TECH-863	09090909	{Arada,"Addis Ketema","Akaky Kaliti",Bole,Gullele,Kirkos,"Kolfe Keranio",Lideta,"Nifas Silk-Lafto",Yeka,"Lemi Kura"}	{"end": "17:00", "days": ["Tue", "Wed", "Thu", "Fri"], "start": "08:00"}	\N	t	\N	2026-05-30 08:02:51.0616
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: yilkal
--

COPY public.users (id, "userID", email, username, password, password_hash, first_name, last_name, role, "phoneNumber", phone, address, bp_number, city, woreda, subcity, kebele, house_plot_number, nearby_landmark, map_location, "languagePreference", language_preference, account_type, organization_name, organization_type, is_active, "isActive", email_verified, "lastLogin", created_at, "createdAt", updated_at) FROM stdin;
1	1	admin@powerlink.com	admin	$2a$10$WfOAFg07ZUFJahhCN7XYkOOycXRo5q87X5h2mE1nFip/RTP4rvJc2	$2a$10$WfOAFg07ZUFJahhCN7XYkOOycXRo5q87X5h2mE1nFip/RTP4rvJc2	Admin	User	admin	+251911000001	+251911000001	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-29 11:01:57.625261	2026-05-29 11:01:57.625261	2026-05-29 11:01:57.625261
2	2	customer@powerlink.com	customer	$2a$10$sFcxwA/G5XactDz1pRGS/ORHact4AsIR7qpKDiX8Z.WCC4k39CjYS	$2a$10$sFcxwA/G5XactDz1pRGS/ORHact4AsIR7qpKDiX8Z.WCC4k39CjYS	John	Doe	customer	+251911000002	+251911000002	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-29 11:01:57.625261	2026-05-29 11:01:57.625261	2026-05-29 11:01:57.625261
3	3	supervisor@powerlink.com	supervisor	$2a$10$95wrAotortpamQXPbqus/O1U.1mucm3pwTYvU1xLzRoY2uW6PiZGG	$2a$10$95wrAotortpamQXPbqus/O1U.1mucm3pwTYvU1xLzRoY2uW6PiZGG	Jane	Smith	supervisor	+251911000003	+251911000003	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-29 11:01:57.625261	2026-05-29 11:01:57.625261	2026-05-29 11:01:57.625261
4	4	technician@powerlink.com	technician	$2a$10$0qdiifPk7MzQ62m.H0GPPes0UlCMohB2ynx4.Wr2J9kLthFYAxovW	$2a$10$0qdiifPk7MzQ62m.H0GPPes0UlCMohB2ynx4.Wr2J9kLthFYAxovW	Mike	Johnson	technician	+251911000004	+251911000004	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-29 11:01:57.625261	2026-05-29 11:01:57.625261	2026-05-29 11:01:57.625261
5	5	abebe@gmail.com	abebe	$2a$10$MQ8MFf58ULtqSu3HcIuvauz0ST0YwuzYqT5x.Ae7jHMG4ZWv0wS8.	\N	\N	\N	technician	0986813580	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-29 11:20:08.560327	2026-05-29 11:20:08.560327	2026-05-29 11:20:08.560327
7	7	abebee@gmail.com	abebee	$2a$10$0mKJsIOVtLi8jpu3mTOTNu2LU.Wwdu1JvJouygMpYwmZPndz8JskC	\N	\N	\N	technician	0999999	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-29 12:05:52.64654	2026-05-29 12:05:52.64654	2026-05-29 12:05:52.64654
8	8	yilkalbewketu8@gmail.com	yilkalbewketu8	$2a$10$7ErhSSnWrX.4u3J/4lpjOOMrLyM.iyouO394ZRyG0VBWbVAKW.aFq	\N	\N	\N	customer	0987878787	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-29 13:42:58.668085	2026-05-29 13:42:58.668085	2026-05-29 13:42:58.668085
6	6	yilkal@gmail.com	yilkal	$2a$10$rOCdtNe0Oo/Gle.bk9VaRus.eYRmpOVAL3ebVDBhrvDsseNjrjuqm	\N	\N	\N	supervisor	+251986813580	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-29 12:00:25.875616	2026-05-29 12:00:25.875616	2026-05-29 12:00:25.875616
9	9	bura@gmail.com	bura	$2a$10$emAKRFgz.FWtS1i.731RpOXg7FLBf0OVZsGUJ6oDxMwmMWdfwDEiu	\N	\N	\N	technician	0909090909	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-30 07:45:34.702923	2026-05-30 07:45:34.702923	2026-05-30 07:45:34.702923
10	10	abebeee@gmail.com	abebeee	$2a$10$h8wXJR6e7/Dzb2GgazZHce0szXV8xvtIUfzlAc59taFUua8o1c4ym	\N	\N	\N	technician	09090909	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-30 08:02:51.0616	2026-05-30 08:02:51.0616	2026-05-30 08:02:51.0616
11	11	epha@gmail.com	epha	$2a$10$zhI7CHGLrOVQsIc0Jwu0DOGpcEzyLSCofZ3Z5ylzigYRdiRsjjSvK	\N	\N	\N	customer	098900000	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-31 00:53:37.779395	2026-05-31 00:53:37.779395	2026-05-31 00:53:37.779395
12	12	tema@gmail.com	tema	$2a$10$yxJ2wzTzu6bSzpqpritDr.CJYRP/RtUgG2chN1lNvn1bQGuD4hfsm	\N	\N	\N	supervisor	09090909	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-31 01:36:31.697962	2026-05-31 01:36:31.697962	2026-05-31 01:36:31.697962
15	15	neba@gmail.com	neba	$2a$10$XSHnPlFUvPuY8fwJBvfggO/8cugWtdj6y15/rmruaTey4Nl6ZqI5a	\N	\N	\N	customer	09090	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-31 03:49:54.157504	2026-05-31 03:49:54.157504	2026-05-31 03:49:54.157504
16	16	tle@gmail.com	tle	$2a$10$yDJIWH4QK8d3IdGxiHUKl.oUzfn2U307YnzWRFK5iI84lojFgOz8G	\N	\N	\N	business	433434	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	English	english	individual	\N	\N	t	t	f	\N	2026-05-31 03:53:12.152433	2026-05-31 03:53:12.152433	2026-05-31 03:53:12.152433
\.


--
-- Name: ChatMessage_id_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public."ChatMessage_id_seq"', 8, true);


--
-- Name: ServiceRequest_ticketID_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public."ServiceRequest_ticketID_seq"', 9, true);


--
-- Name: admin_profiles_profileID_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public."admin_profiles_profileID_seq"', 1, false);


--
-- Name: announcement1_id_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public.announcement1_id_seq', 13, true);


--
-- Name: business_profiles_profileID_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public."business_profiles_profileID_seq"', 1, true);


--
-- Name: customer_profiles_profileID_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public."customer_profiles_profileID_seq"', 6, true);


--
-- Name: new_connection_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public.new_connection_requests_id_seq', 9, true);


--
-- Name: notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public.notifications_id_seq', 205, true);


--
-- Name: outages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public.outages_id_seq', 1, false);


--
-- Name: payments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public.payments_id_seq', 26, true);


--
-- Name: relocation_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public.relocation_requests_id_seq', 1, false);


--
-- Name: service_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public.service_requests_id_seq', 29, true);


--
-- Name: supervisor_profiles_profileID_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public."supervisor_profiles_profileID_seq"', 2, true);


--
-- Name: technician_profiles_profileID_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public."technician_profiles_profileID_seq"', 2, true);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public.users_id_seq', 16, true);


--
-- Name: users_userid_seq; Type: SEQUENCE SET; Schema: public; Owner: yilkal
--

SELECT pg_catalog.setval('public.users_userid_seq', 16, true);


--
-- Name: ChatMessage ChatMessage_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public."ChatMessage"
    ADD CONSTRAINT "ChatMessage_pkey" PRIMARY KEY (id);


--
-- Name: ServiceRequest ServiceRequest_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public."ServiceRequest"
    ADD CONSTRAINT "ServiceRequest_pkey" PRIMARY KEY ("ticketID");


--
-- Name: admin_profiles admin_profiles_employeeID_key; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.admin_profiles
    ADD CONSTRAINT "admin_profiles_employeeID_key" UNIQUE ("employeeID");


--
-- Name: admin_profiles admin_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.admin_profiles
    ADD CONSTRAINT admin_profiles_pkey PRIMARY KEY ("profileID");


--
-- Name: announcement1 announcement1_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.announcement1
    ADD CONSTRAINT announcement1_pkey PRIMARY KEY (id);


--
-- Name: business_profiles business_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.business_profiles
    ADD CONSTRAINT business_profiles_pkey PRIMARY KEY ("profileID");


--
-- Name: customer_profiles customer_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.customer_profiles
    ADD CONSTRAINT customer_profiles_pkey PRIMARY KEY ("profileID");


--
-- Name: new_connection_requests new_connection_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.new_connection_requests
    ADD CONSTRAINT new_connection_requests_pkey PRIMARY KEY (id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: outages outages_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.outages
    ADD CONSTRAINT outages_pkey PRIMARY KEY (id);


--
-- Name: payments payments_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_pkey PRIMARY KEY (id);


--
-- Name: relocation_requests relocation_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.relocation_requests
    ADD CONSTRAINT relocation_requests_pkey PRIMARY KEY (id);


--
-- Name: service_requests service_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.service_requests
    ADD CONSTRAINT service_requests_pkey PRIMARY KEY (id);


--
-- Name: service_requests service_requests_ticket_id_key; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.service_requests
    ADD CONSTRAINT service_requests_ticket_id_key UNIQUE (ticket_id);


--
-- Name: supervisor_profiles supervisor_profiles_employeeID_key; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.supervisor_profiles
    ADD CONSTRAINT "supervisor_profiles_employeeID_key" UNIQUE ("employeeID");


--
-- Name: supervisor_profiles supervisor_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.supervisor_profiles
    ADD CONSTRAINT supervisor_profiles_pkey PRIMARY KEY ("profileID");


--
-- Name: technician_profiles technician_profiles_employeeID_key; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.technician_profiles
    ADD CONSTRAINT "technician_profiles_employeeID_key" UNIQUE ("employeeID");


--
-- Name: technician_profiles technician_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.technician_profiles
    ADD CONSTRAINT technician_profiles_pkey PRIMARY KEY ("profileID");


--
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: idx_admin_profiles_employeeid; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_admin_profiles_employeeid ON public.admin_profiles USING btree ("employeeID");


--
-- Name: idx_admin_profiles_userid; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_admin_profiles_userid ON public.admin_profiles USING btree ("userID");


--
-- Name: idx_announcement1_created_at; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_announcement1_created_at ON public.announcement1 USING btree (created_at);


--
-- Name: idx_announcement1_type; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_announcement1_type ON public.announcement1 USING btree (type);


--
-- Name: idx_business_profiles_userid; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_business_profiles_userid ON public.business_profiles USING btree ("userID");


--
-- Name: idx_chatmessage_conversation_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_chatmessage_conversation_id ON public."ChatMessage" USING btree (conversation_id);


--
-- Name: idx_chatmessage_created_at; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_chatmessage_created_at ON public."ChatMessage" USING btree (created_at);


--
-- Name: idx_chatmessage_recipient_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_chatmessage_recipient_id ON public."ChatMessage" USING btree (recipient_id);


--
-- Name: idx_chatmessage_sender_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_chatmessage_sender_id ON public."ChatMessage" USING btree (sender_id);


--
-- Name: idx_customer_profiles_userid; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_customer_profiles_userid ON public.customer_profiles USING btree ("userID");


--
-- Name: idx_ncr_service_request_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_ncr_service_request_id ON public.new_connection_requests USING btree (service_request_id);


--
-- Name: idx_ncr_ticket_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_ncr_ticket_id ON public.new_connection_requests USING btree (ticket_id);


--
-- Name: idx_ncr_user_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_ncr_user_id ON public.new_connection_requests USING btree (user_id);


--
-- Name: idx_notif_created_at; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_notif_created_at ON public.notifications USING btree (created_at DESC);


--
-- Name: idx_notif_user_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_notif_user_id ON public.notifications USING btree (user_id);


--
-- Name: idx_notifications_user_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_notifications_user_id ON public.notifications USING btree (user_id);


--
-- Name: idx_outages_created_at; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_outages_created_at ON public.outages USING btree (created_at);


--
-- Name: idx_outages_reported_by; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_outages_reported_by ON public.outages USING btree (reported_by);


--
-- Name: idx_outages_status; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_outages_status ON public.outages USING btree (status);


--
-- Name: idx_outages_urgency; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_outages_urgency ON public.outages USING btree (urgency);


--
-- Name: idx_payments_service_request_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_payments_service_request_id ON public.payments USING btree (service_request_id);


--
-- Name: idx_payments_sr_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_payments_sr_id ON public.payments USING btree (service_request_id);


--
-- Name: idx_payments_status; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_payments_status ON public.payments USING btree (status);


--
-- Name: idx_relocation_service_request_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_relocation_service_request_id ON public.relocation_requests USING btree (service_request_id);


--
-- Name: idx_relocation_sr_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_relocation_sr_id ON public.relocation_requests USING btree (service_request_id);


--
-- Name: idx_relocation_ticket_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_relocation_ticket_id ON public.relocation_requests USING btree (ticket_id);


--
-- Name: idx_service_request_status; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_service_request_status ON public."ServiceRequest" USING btree (status);


--
-- Name: idx_service_request_submissiondate; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_service_request_submissiondate ON public."ServiceRequest" USING btree ("submissionDate");


--
-- Name: idx_service_request_technicianid; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_service_request_technicianid ON public."ServiceRequest" USING btree ("technicianID");


--
-- Name: idx_service_request_userid; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_service_request_userid ON public."ServiceRequest" USING btree ("userID");


--
-- Name: idx_service_requests_assigned_to; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_service_requests_assigned_to ON public.service_requests USING btree (assigned_to);


--
-- Name: idx_service_requests_created_at; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_service_requests_created_at ON public.service_requests USING btree (created_at);


--
-- Name: idx_service_requests_created_by; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_service_requests_created_by ON public.service_requests USING btree (created_by);


--
-- Name: idx_service_requests_priority; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_service_requests_priority ON public.service_requests USING btree (priority);


--
-- Name: idx_service_requests_service_type; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_service_requests_service_type ON public.service_requests USING btree (service_type);


--
-- Name: idx_service_requests_status; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_service_requests_status ON public.service_requests USING btree (status);


--
-- Name: idx_service_requests_ticket_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_service_requests_ticket_id ON public.service_requests USING btree (ticket_id);


--
-- Name: idx_sr_assigned_to; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_sr_assigned_to ON public.service_requests USING btree (assigned_to);


--
-- Name: idx_sr_created_at; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_sr_created_at ON public.service_requests USING btree (created_at DESC);


--
-- Name: idx_sr_created_by; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_sr_created_by ON public.service_requests USING btree (created_by);


--
-- Name: idx_sr_service_type; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_sr_service_type ON public.service_requests USING btree (service_type);


--
-- Name: idx_sr_status; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_sr_status ON public.service_requests USING btree (status);


--
-- Name: idx_sr_status_priority_created; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_sr_status_priority_created ON public.service_requests USING btree (status, priority, created_at DESC);


--
-- Name: idx_sr_ticket_id; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_sr_ticket_id ON public.service_requests USING btree (ticket_id);


--
-- Name: idx_supervisor_profiles_employeeid; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_supervisor_profiles_employeeid ON public.supervisor_profiles USING btree ("employeeID");


--
-- Name: idx_supervisor_profiles_userid; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_supervisor_profiles_userid ON public.supervisor_profiles USING btree ("userID");


--
-- Name: idx_technician_profiles_employeeid; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_technician_profiles_employeeid ON public.technician_profiles USING btree ("employeeID");


--
-- Name: idx_technician_profiles_isavailable; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_technician_profiles_isavailable ON public.technician_profiles USING btree ("isAvailable");


--
-- Name: idx_technician_profiles_userid; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_technician_profiles_userid ON public.technician_profiles USING btree ("userID");


--
-- Name: idx_users_account_type; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_users_account_type ON public.users USING btree (account_type);


--
-- Name: idx_users_bp_number; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_users_bp_number ON public.users USING btree (bp_number);


--
-- Name: idx_users_city; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_users_city ON public.users USING btree (city);


--
-- Name: idx_users_created_at; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_users_created_at ON public.users USING btree (created_at);


--
-- Name: idx_users_email; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_users_email ON public.users USING btree (email);


--
-- Name: idx_users_role; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_users_role ON public.users USING btree (role);


--
-- Name: idx_users_username; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_users_username ON public.users USING btree (username);


--
-- Name: idx_users_woreda; Type: INDEX; Schema: public; Owner: yilkal
--

CREATE INDEX idx_users_woreda ON public.users USING btree (woreda);


--
-- Name: ServiceRequest ServiceRequest_technicianID_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public."ServiceRequest"
    ADD CONSTRAINT "ServiceRequest_technicianID_fkey" FOREIGN KEY ("technicianID") REFERENCES public.technician_profiles("profileID") ON DELETE SET NULL;


--
-- Name: ServiceRequest ServiceRequest_userID_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public."ServiceRequest"
    ADD CONSTRAINT "ServiceRequest_userID_fkey" FOREIGN KEY ("userID") REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: admin_profiles admin_profiles_userID_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.admin_profiles
    ADD CONSTRAINT "admin_profiles_userID_fkey" FOREIGN KEY ("userID") REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: announcement1 announcement1_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.announcement1
    ADD CONSTRAINT announcement1_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: business_profiles business_profiles_userID_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.business_profiles
    ADD CONSTRAINT "business_profiles_userID_fkey" FOREIGN KEY ("userID") REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: customer_profiles customer_profiles_userID_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.customer_profiles
    ADD CONSTRAINT "customer_profiles_userID_fkey" FOREIGN KEY ("userID") REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: new_connection_requests new_connection_requests_service_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.new_connection_requests
    ADD CONSTRAINT new_connection_requests_service_request_id_fkey FOREIGN KEY (service_request_id) REFERENCES public."ServiceRequest"("ticketID") ON DELETE SET NULL;


--
-- Name: new_connection_requests new_connection_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.new_connection_requests
    ADD CONSTRAINT new_connection_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE CASCADE;


--
-- Name: outages outages_reported_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.outages
    ADD CONSTRAINT outages_reported_by_fkey FOREIGN KEY (reported_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: payments payments_service_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.payments
    ADD CONSTRAINT payments_service_request_id_fkey FOREIGN KEY (service_request_id) REFERENCES public.service_requests(id) ON DELETE CASCADE;


--
-- Name: relocation_requests relocation_requests_service_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.relocation_requests
    ADD CONSTRAINT relocation_requests_service_request_id_fkey FOREIGN KEY (service_request_id) REFERENCES public."ServiceRequest"("ticketID") ON DELETE SET NULL;


--
-- Name: relocation_requests relocation_requests_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.relocation_requests
    ADD CONSTRAINT relocation_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: service_requests service_requests_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.service_requests
    ADD CONSTRAINT service_requests_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: service_requests service_requests_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.service_requests
    ADD CONSTRAINT service_requests_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: supervisor_profiles supervisor_profiles_userID_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.supervisor_profiles
    ADD CONSTRAINT "supervisor_profiles_userID_fkey" FOREIGN KEY ("userID") REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: technician_profiles technician_profiles_userID_fkey; Type: FK CONSTRAINT; Schema: public; Owner: yilkal
--

ALTER TABLE ONLY public.technician_profiles
    ADD CONSTRAINT "technician_profiles_userID_fkey" FOREIGN KEY ("userID") REFERENCES public.users(id) ON DELETE SET NULL;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO yilkal;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO yilkal;


--
-- PostgreSQL database dump complete
--

\unrestrict 2YemfUzRgenn4FEiMclEjfcTUiGxctf0iLZYif6Kh35Q8QUwARhtcpuZCdgr8GA

