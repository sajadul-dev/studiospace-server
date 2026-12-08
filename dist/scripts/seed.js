import "dotenv/config";
import { closeDB, connectDB, getBookingsCollection, getReviewsCollection, getStudiosCollection, } from "../config/db.js";
import { recalculateStudioRating } from "../utils/studio.utils.js";
const SEED_STUDIOS = [
    {
        studio: {
            title: "Aperture Daylight Cyclorama Loft",
            category: "Photo Studio",
            hourlyRate: 145,
            securityDeposit: 250,
            maxCapacity: 18,
            location: "SoHo, New York, NY",
            imageUrl: "https://images.unsplash.com/photo-1554941829-202a0b2403b8?auto=format&fit=crop&w=1400&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1554941829-202a0b2403b8?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1400&q=80",
            ],
            amenities: [
                "24ft Pre-Lit White Cyclorama",
                "South-Facing Industrial Windows",
                "Profoto Pro-11 Pack & Heads",
                "Private Hair & Makeup Station",
                "Client Tether Village + 4K EIZO Monitor",
                "Freight Elevator Access",
            ],
            overview: "A sun-drenched 3,200 sq ft corner loft in SoHo anchored by a freshly painted 24-foot two-wall cyclorama. Outfitted with motorized blackout shades, heavy-duty grip C-stands, steamer rack, and an isolated styling suite for lookbooks, editorial covers, and e-commerce campaigns.",
            rating: 4.9,
            reviewCount: 0,
            ownerName: "Elena Vance",
            ownerEmail: "elena@apertureloft.studio",
            ownerImage: null,
        },
        reviews: [
            {
                userName: "Maya Lin",
                userEmail: "maya.lin@editorialcollective.co",
                rating: 5,
                comment: "Morning light hits the cyc wall at a gorgeous angle from 9 AM through 2 PM. Freight load-in was seamless for our wardrobe trunks.",
            },
            {
                userName: "Darius Cole",
                userEmail: "darius@colecommercial.com",
                rating: 5,
                comment: "Super clean cyc surface, reliable fiber Wi-Fi for live client Capture One streaming, and zero ambient street noise.",
            },
        ],
    },
    {
        studio: {
            title: "Lumen Editorial & Beauty Suite",
            category: "Photo Studio",
            hourlyRate: 115,
            securityDeposit: 150,
            maxCapacity: 10,
            location: "Silver Lake, Los Angeles, CA",
            imageUrl: "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=1400&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1520390138845-fd2d229dd553?auto=format&fit=crop&w=1400&q=80",
            ],
            amenities: [
                "Savage 9ft Seamless Backdrop Wall",
                "Broncolor Siros Strobe Kit",
                "2x Hollywood Vanity Mirrors",
                "Espresso Bar & Catering Counter",
                "Tethered Capture Cart",
            ],
            overview: "Designed specifically for beauty campaigns, portraiture, and product tabletop shoots. Features curated neutral plaster textures, ceiling-mounted rail pantographs, and a climate-controlled glam room separated from the shooting bay.",
            rating: 4.8,
            reviewCount: 0,
            ownerName: "Marcus Sterling",
            ownerEmail: "marcus@lumenla.studio",
            ownerImage: null,
        },
        reviews: [
            {
                userName: "Sienna Brooks",
                userEmail: "sienna@brooksbeauty.io",
                rating: 5,
                comment: "The vanity lighting is color-accurate at 5600K and the Broncolor modifiers saved our crew hours of setup.",
            },
        ],
    },
    {
        studio: {
            title: "Noir & Chiaroscuro Portrait Atelier",
            category: "Photo Studio",
            hourlyRate: 85,
            securityDeposit: 100,
            maxCapacity: 8,
            location: "West Loop, Chicago, IL",
            imageUrl: "https://images.unsplash.com/photo-1520390138845-fd2d229dd553?auto=format&fit=crop&w=1400&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1520390138845-fd2d229dd553?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1400&q=80",
            ],
            amenities: [
                "Matte Charcoal Acoustic Walls",
                "Aputure 600d Pro & Optical Snoot",
                "Hand-Painted Canvas Backdrops",
                "Wardrobe Steamer & Changing Nook",
                "Dedicated Ground-Level Parking",
            ],
            overview: "An intimate low-key portrait and theatrical headshot studio with matte dark-charcoal walls to eliminate stray bounce. Includes three hand-painted canvas drops, parabolic reflectors, and silent climate control.",
            rating: 4.7,
            reviewCount: 0,
            ownerName: "Priya Nair",
            ownerEmail: "priya@noirstudio.chi",
            ownerImage: null,
        },
        reviews: [
            {
                userName: "Theo Grant",
                userEmail: "theo@grantportraits.com",
                rating: 5,
                comment: "Best negative-fill control room in Chicago. Hand-painted olive canvas backdrop photographed beautifully.",
            },
        ],
    },
    {
        studio: {
            title: "Stage B — Acoustic Cyc & Motion Control",
            category: "Sound Stage",
            hourlyRate: 220,
            securityDeposit: 500,
            maxCapacity: 35,
            location: "Burbank, CA",
            imageUrl: "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1400&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1400&q=80",
            ],
            amenities: [
                "NC-20 Soundproofed 4,800 sq ft Stage",
                "400-Amp 3-Phase Camlock Power",
                "Pre-Rigged DMX Overhead SkyPanel Grid",
                "Drive-In Elephant Door (14ft x 16ft)",
                "Green Room & Production Office",
                "10Gbps Symmetrical Fiber",
            ],
            overview: "Full-scale commercial and music-video sound stage rated to NC-20 acoustic isolation. Features a drive-in elephant door for hero vehicles, 22-foot overhead truss grid with DMX SkyPanels, and dedicated client video village.",
            rating: 4.9,
            reviewCount: 0,
            ownerName: "Julian Mercer",
            ownerEmail: "julian@stageburbank.film",
            ownerImage: null,
        },
        reviews: [
            {
                userName: "Nadia Ortiz",
                userEmail: "nadia@ortizfilms.tv",
                rating: 5,
                comment: "Recorded dialogue cleanly during heavy rain outside—zero bleed. Overhead DMX grid shaved half a day off our pre-light.",
            },
            {
                userName: "Kenji Sato",
                userEmail: "kenji@satovfx.com",
                rating: 5,
                comment: "Plenty of camlock power and easy truck bay access. Production office AC and fiber were rock solid.",
            },
        ],
    },
    {
        studio: {
            title: "Kinetix Virtual Production & Grip Stage",
            category: "Sound Stage",
            hourlyRate: 195,
            securityDeposit: 400,
            maxCapacity: 28,
            location: "Greenpoint, Brooklyn, NY",
            imageUrl: "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1400&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1400&q=80",
            ],
            amenities: [
                "Chroma Green & Hard Cyc Corner",
                "1-Ton Grip & Electric Package Included",
                "Silent Whisper-Flow HVAC",
                "DIT & Color Grading Suite",
                "Kitchenette & Talent Holding",
            ],
            overview: "Turnkey Brooklyn production stage engineered for narrative indie shoots, branded documentaries, and chroma-key compositing. Comes stocked with a full 1-ton grip truck inventory and isolated DIT workstation.",
            rating: 4.8,
            reviewCount: 0,
            ownerName: "Devon Brooks",
            ownerEmail: "devon@kinetixstage.nyc",
            ownerImage: null,
        },
        reviews: [
            {
                userName: "Hannah Cho",
                userEmail: "hannah@chocinema.org",
                rating: 5,
                comment: "Having the 1-ton grip package pre-staged saved us a truck rental. Whisper HVAC kept the room comfortable all day.",
            },
        ],
    },
    {
        studio: {
            title: "Signal & Story 4-Mic Broadcast Suite",
            category: "Podcast Room",
            hourlyRate: 65,
            securityDeposit: 75,
            maxCapacity: 6,
            location: "Williamsburg, Brooklyn, NY",
            imageUrl: "https://images.unsplash.com/photo-1589903308904-1010c2294adc?auto=format&fit=crop&w=1400&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1589903308904-1010c2294adc?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1400&q=80",
            ],
            amenities: [
                "4x Shure SM7B on Yellowtec Arms",
                "RODECaster Pro II Multitrack Console",
                "3x Sony FX30 4K Camera Angles",
                "Acoustic Oak Slat Diffusion",
                "Live Remote Guest Call-In Bridge",
            ],
            overview: "Warm architectural wood-slat podcast room tuned for crisp broadcast speech with zero room flutter. Capture multitrack WAV audio and synchronized 4K multi-cam video straight to your SSD or cloud drive.",
            rating: 4.9,
            reviewCount: 0,
            ownerName: "Elena Vance",
            ownerEmail: "elena@apertureloft.studio",
            ownerImage: null,
        },
        reviews: [
            {
                userName: "Liam Patel",
                userEmail: "liam@founderdispatch.fm",
                rating: 5,
                comment: "Walked in with an SD card and walked out with three synced 4K ProRes angles and clean multitrack stems.",
            },
            {
                userName: "Claire Moreau",
                userEmail: "claire@culturecast.co",
                rating: 5,
                comment: "Guests loved the lounge chairs and acoustic warmth. Remote Riverside bridge worked without a hitch.",
            },
        ],
    },
    {
        studio: {
            title: "Vanguard Video Podcast & Lounge",
            category: "Podcast Room",
            hourlyRate: 75,
            securityDeposit: 100,
            maxCapacity: 8,
            location: "East Cesar Chavez, Austin, TX",
            imageUrl: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1400&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=1400&q=80",
            ],
            amenities: [
                "Modular Mid-Century Sofa Set",
                "4x Electro-Voice RE20 Microphones",
                "ATEM Mini Extreme ISO Switcher",
                "Customizable RGB Tube Practicals",
                "On-Site Producer Booth",
            ],
            overview: "Built for long-form conversational video shows and creator roundtables. Ditch the desk for modular walnut-and-bouclé lounge seating lit by customizable Astera pixel tubes and soft key panels.",
            rating: 4.8,
            reviewCount: 0,
            ownerName: "Sofia Lindqvist",
            ownerEmail: "sofia@vanguardcast.fm",
            ownerImage: null,
        },
        reviews: [
            {
                userName: "Omar Hassan",
                userEmail: "omar@austincreators.io",
                rating: 5,
                comment: "The living-room framing feels editorial rather than corporate, and the live ATEM ISO switch saved days of editing.",
            },
        ],
    },
    {
        studio: {
            title: "Midtown Glass-Booth Audio Lab",
            category: "Podcast Room",
            hourlyRate: 55,
            securityDeposit: 50,
            maxCapacity: 4,
            location: "Midtown, Atlanta, GA",
            imageUrl: "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=1400&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1589903308904-1010c2294adc?auto=format&fit=crop&w=1400&q=80",
            ],
            amenities: [
                "Double-Paned Vocal Isolation Window",
                "2x Neumann TLM 103 Condensers",
                "Universal Audio Apollo x4 Interface",
                "Teleprompter Rig for ADR & Narration",
                "Complimentary Cold Brew & Tea",
            ],
            overview: "Precision voiceover, audiobook narration, and two-host podcast booth featuring an isolated engineer desk behind double-paned acoustic glass. Tuned to -65dB noise floor for broadcast mastering.",
            rating: 4.7,
            reviewCount: 0,
            ownerName: "Priya Nair",
            ownerEmail: "priya@noirstudio.chi",
            ownerImage: null,
        },
        reviews: [
            {
                userName: "Rachel Kim",
                userEmail: "rachel@audiblevoices.net",
                rating: 5,
                comment: "Noise floor is dead silent—passed ACX audiobook specs on the very first take without heavy de-noising.",
            },
        ],
    },
    {
        studio: {
            title: "Analog Vault Neve Mixing & Live Room",
            category: "Music Suite",
            hourlyRate: 160,
            securityDeposit: 300,
            maxCapacity: 12,
            location: "Berry Hill, Nashville, TN",
            imageUrl: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1400&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1400&q=80",
            ],
            amenities: [
                "32-Channel Neve Custom Console",
                "ATC SCM45A & Yamaha NS-10 Monitors",
                "650 sq ft Cedar-Treated Live Drum Room",
                "1968 Ludwig Vintage Kit & Hammond B3",
                "Outboard 1176, LA-2A & Pultec Racks",
            ],
            overview: "Flagship tracking and hybrid analog mixing facility built around a 32-channel Neve console and floating cedar-plank live room. Includes a full backline of vintage tube amps, Rhodes Mk1, and two isolation booths.",
            rating: 5.0,
            reviewCount: 0,
            ownerName: "Julian Mercer",
            ownerEmail: "julian@stageburbank.film",
            ownerImage: null,
        },
        reviews: [
            {
                userName: "Caleb Vance",
                userEmail: "caleb@sunbeltrecords.com",
                rating: 5,
                comment: "Drum room punch is unreal. Patchbay is impeccably labeled and the ATC monitors translate effortlessly.",
            },
            {
                userName: "Iris Monroe",
                userEmail: "iris@monroesound.com",
                rating: 5,
                comment: "Tracking vocals through the U47 and LA-2A felt effortless. Easily our go-to Nashville room.",
            },
        ],
    },
    {
        studio: {
            title: "Waveform Synth & Vocal Isolation Lab",
            category: "Music Suite",
            hourlyRate: 95,
            securityDeposit: 150,
            maxCapacity: 5,
            location: "Echo Park, Los Angeles, CA",
            imageUrl: "https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=1400&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1519683109079-d5f539e1542f?auto=format&fit=crop&w=1400&q=80",
            ],
            amenities: [
                "Prophet-6, Juno-106 & Moog Sub 37",
                "Focal Trio6 Be Studio Monitors",
                "Sony C-800G Style Vocal Chain",
                "Pro Tools HDX & Ableton Push 3",
                "Private Courtyard Patio",
            ],
            overview: "Boutique producer room and songwriting suite stacked with classic polyphonic analog synths, treated bass traps, and a dedicated dead vocal booth. Perfect for topline writing camps and beat production.",
            rating: 4.8,
            reviewCount: 0,
            ownerName: "Marcus Sterling",
            ownerEmail: "marcus@lumenla.studio",
            ownerImage: null,
        },
        reviews: [
            {
                userName: "Zane Mercer",
                userEmail: "zane@neonpulse.audio",
                rating: 5,
                comment: "Having the Juno-106 and Sub 37 pre-wired into the patchbay sparked three finished demos in one afternoon.",
            },
        ],
    },
    {
        studio: {
            title: "Foundry North Light Sculpture & Canvas Loft",
            category: "Art Workshop",
            hourlyRate: 60,
            securityDeposit: 100,
            maxCapacity: 16,
            location: "Bushwick, Brooklyn, NY",
            imageUrl: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1400&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=1400&q=80",
            ],
            amenities: [
                "14ft North-Facing Factory Skylights",
                "Heavy-Duty Utility Slop Sink",
                "6x Rolling Studio Easels & Flat Files",
                "Ventilated Spray & Resin Hood",
                "Sealed Concrete Floors",
            ],
            overview: "Expansive 1,900 sq ft industrial painting and mixed-media workshop bathed in consistent north daylight. Equipped with rolling worktables, oversized canvas stretch walls, and industrial ventilation for oil or resin workshops.",
            rating: 4.9,
            reviewCount: 0,
            ownerName: "Devon Brooks",
            ownerEmail: "devon@kinetixstage.nyc",
            ownerImage: null,
        },
        reviews: [
            {
                userName: "Amara Okafor",
                userEmail: "amara@okaforfineart.com",
                rating: 5,
                comment: "Hosted a 12-person figure painting workshop here—skylight diffusion is gorgeous and cleanup at the slop sink was easy.",
            },
        ],
    },
    {
        studio: {
            title: "Kiln & Pigment Ceramic Printmaking Studio",
            category: "Art Workshop",
            hourlyRate: 45,
            securityDeposit: 75,
            maxCapacity: 12,
            location: "Pearl District, Portland, OR",
            imageUrl: "https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=1400&q=80",
            gallery: [
                "https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=1400&q=80",
                "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=1400&q=80",
            ],
            amenities: [
                "Etching & Relief Printmaking Press",
                "4x Shimpo Whisper Pottery Wheels",
                "Butcher-Block Community Worktables",
                "Drying Racks & Clay Trap Sink",
                "Natural Linen Aprons Provided",
            ],
            overview: "Sunlit craft and fine-art studio tailored for small-group ceramics, linocut printmaking, and textile dyeing workshops. Includes four silent Shimpo wheels, a Takach etching press, and ample drying shelving.",
            rating: 4.8,
            reviewCount: 0,
            ownerName: "Sofia Lindqvist",
            ownerEmail: "sofia@vanguardcast.fm",
            ownerImage: null,
        },
        reviews: [
            {
                userName: "Nora Takahashi",
                userEmail: "nora@pnwprintguild.org",
                rating: 5,
                comment: "The Takach press bed glides smoothly and the butcher-block tables are ideal for group zine and relief workshops.",
            },
        ],
    },
];
async function runSeed() {
    const isConnected = await connectDB();
    if (!isConnected) {
        throw new Error("Could not connect to MongoDB. Check MONGODB_URI in .env before running npm run seed.");
    }
    try {
        const studiosCollection = getStudiosCollection();
        const reviewsCollection = getReviewsCollection();
        const bookingsCollection = getBookingsCollection();
        const seededStudioIds = [];
        let firstStudioDoc = null;
        for (const item of SEED_STUDIOS) {
            const now = new Date();
            const existing = await studiosCollection.findOne({
                title: item.studio.title,
            });
            let studioId;
            if (existing?._id) {
                await studiosCollection.updateOne({ _id: existing._id }, {
                    $set: {
                        ...item.studio,
                        updatedAt: now,
                    },
                });
                studioId = existing._id;
            }
            else {
                const result = await studiosCollection.insertOne({
                    ...item.studio,
                    createdAt: now,
                    updatedAt: now,
                });
                studioId = result.insertedId;
            }
            seededStudioIds.push(studioId);
            const normalizedStudioId = studioId.toHexString();
            if (!firstStudioDoc) {
                firstStudioDoc = {
                    _id: studioId,
                    ...item.studio,
                    createdAt: existing?.createdAt ?? now,
                    updatedAt: now,
                };
            }
            for (const reviewTemplate of item.reviews) {
                const existingReview = await reviewsCollection.findOne({
                    studioId: normalizedStudioId,
                    userEmail: reviewTemplate.userEmail,
                });
                if (!existingReview) {
                    const reviewDoc = {
                        studioId: normalizedStudioId,
                        userName: reviewTemplate.userName,
                        userEmail: reviewTemplate.userEmail,
                        userImage: null,
                        rating: reviewTemplate.rating,
                        comment: reviewTemplate.comment,
                        createdAt: new Date(),
                    };
                    await reviewsCollection.insertOne(reviewDoc);
                }
            }
            await recalculateStudioRating(studioId);
        }
        if (firstStudioDoc) {
            const sampleInvoice = "SS-2026-1001";
            const sampleStartHour = 10;
            const sampleEndHour = 14;
            const sampleTotalHours = sampleEndHour - sampleStartHour;
            const sampleTotalAmount = sampleTotalHours * firstStudioDoc.hourlyRate +
                firstStudioDoc.securityDeposit;
            const sampleBooking = {
                studioId: firstStudioDoc._id.toHexString(),
                studioTitle: firstStudioDoc.title,
                studioImage: firstStudioDoc.imageUrl,
                studioCategory: firstStudioDoc.category,
                studioLocation: firstStudioDoc.location,
                hostEmail: firstStudioDoc.ownerEmail,
                hostName: firstStudioDoc.ownerName,
                userEmail: "demo.producer@studiospace.app",
                userName: "Jordan Rivera",
                date: "2026-12-15",
                startTime: "10:00",
                endTime: "14:00",
                startHour: sampleStartHour,
                endHour: sampleEndHour,
                totalHours: sampleTotalHours,
                hourlyRate: firstStudioDoc.hourlyRate,
                securityDeposit: firstStudioDoc.securityDeposit,
                totalAmount: sampleTotalAmount,
                notes: "Autumn footwear lookbook campaign — 3-person crew with strobe kit.",
                status: "Confirmed",
                invoiceNumber: sampleInvoice,
                createdAt: new Date(),
                updatedAt: new Date(),
            };
            await bookingsCollection.updateOne({ invoiceNumber: sampleInvoice }, {
                $setOnInsert: sampleBooking,
            }, { upsert: true });
        }
        console.log(`[seed] Seeded ${seededStudioIds.length} studios across all 5 categories, verified reviews, and 1 sample Confirmed booking (SS-2026-1001).`);
    }
    finally {
        await closeDB();
    }
}
runSeed()
    .then(() => {
    process.exit(0);
})
    .catch((error) => {
    console.error("[seed] Failed:", error);
    process.exit(1);
});
//# sourceMappingURL=seed.js.map