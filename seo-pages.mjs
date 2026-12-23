/* Newria: makes a real page for every product, brand and category, plus sitemap.xml and robots.txt,
   so Google can find them. It reads public/index.html each time the server starts, so names and
   prices always match the shop. If anything goes wrong it stops quietly and the shop is not affected. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = 'https://newria.com.lk';
const PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');

const KOREAN = new Set(['beautyofjoseon', 'cosrx', 'skin1004', 'anua', 'dralthea', 'laneige', 'medicube', 'aestura', 'torriden',
  'roundlab', 'mixsoon', 'mediheal', 'drjart', 'belif', 'haruharuwonder', 'manyo', 'romnd', 'peripera']);

/* id in index.html, page address, heading, introduction */
const CATS = [
  ['products-type-cleanser', 'cleansers', 'Face Cleansers', 'Gel, foam and milk cleansers for a daily wash. Use one morning and night as the first step of your routine or second at night if you start with a cleansing oil.'],
  ['products-type-toner', 'toners', 'Toners and Toner Pads', 'Toners go on straight after cleansing, while your skin is still slightly damp. Hydrating toners suit most people daily, while exfoliating ones are best started slowly.'],
  ['products-type-serum', 'serums', 'Serums and Ampoules', 'Serums and ampoules are light layers used after toner and before moisturizer. Pick one by what your skin needs most, such as hydration, calming or a brighter look.'],
  ['products-type-moisturizer', 'moisturizers', 'Moisturizers and Creams', 'In Sri Lanka\u2019s humidity, many people like a light gel cream in the day and something richer at night or in air conditioning.'],
  ['products-type-sunscreen', 'sunscreens', 'Sunscreens', 'Sunscreen is the last step of your morning skincare. Use it every day, even when it is cloudy and top it up when you are outdoors.'],
  ['products-type-mask', 'face-masks', 'Face Masks', 'Sheet masks and sleeping masks give your skin an extra boost of moisture once or twice a week.'],
  ['products-skincare-dry', 'skincare-for-dry-skin', 'Skincare for Dry Skin', 'Creamy cleansers, hydrating layers and barrier creams picked for skin that feels tight, flaky or dehydrated.'],
  ['products-skincare-oily', 'skincare-for-oily-skin', 'Skincare for Oily and Acne Prone Skin', 'Lightweight textures and pore care picks for skin that gets shiny quickly in our heat and humidity.'],
  ['products-skincare-sensitive', 'skincare-for-sensitive-skin', 'Skincare for Sensitive Skin', 'Gentle, calming products for skin that turns red or stings easily. Patch test anything new before using it on your whole face.'],
  ['products-type-foundation', 'foundation', 'Foundation and Cushions', 'Liquid foundations and cushions for light to full coverage. Check the shade in natural light if you can.'],
  ['products-type-lipgloss', 'lip-gloss-and-tint', 'Lip Gloss and Lip Tint', 'Glossy, glowy and juicy lip colours for every day.'],
  ['products-type-lipstick', 'lipstick', 'Lipstick', 'Matte, velvet and satin lipsticks, from soft everyday shades to bold reds.'],
  ['products-type-eyeliner', 'eyeliner', 'Eyeliner', 'Pen, liquid and pencil liners for a soft line or a sharp wing.'],
  ['products-type-mascara', 'mascara', 'Mascara', 'Mascaras for length, curl and volume.'],
  ['products-type-eyebrow', 'eyebrow-pencils', 'Eyebrow Pencils', 'Fine and slanted brow pencils for natural looking brows.'],
  ['products-type-palette', 'eyeshadow-palettes', 'Eyeshadow Palettes', 'Neutral and colourful palettes for quick day looks and full evening eyes.'],
  ['products-type-blush', 'blush', 'Blush', 'Powder, cream and liquid blush for a fresh flush of colour.']
];

/* How to use, by brand|product. A new product without an entry simply has no How to use section. */
const HOW = {
  "beautyofjoseon|glowserumpropolisniacinamide": ["After cleansing and toner, put 2 to 3 drops into your palm. Keep the dropper off your skin so it stays clean.", "Pat gently over your face and neck until it sinks in.", "Follow with moisturizer. Use morning and night and always wear sunscreen in the daytime."],
  "beautyofjoseon|reliefsunriceprobioticsspf50": ["Use as the last step of your morning skincare, before makeup.", "Apply plenty to your face, neck and ears. About two finger lengths is a good guide for the face.", "Put it on 15 minutes before you go out, even on cloudy days.", "Top up every 2 hours when you are outdoors and after swimming or sweating."],
  "cosrx|advancedsnail96mucinpoweressence": ["After cleansing and toner, smooth a small amount over your face.", "Pat gently until it sinks in. It feels a little stretchy at first, which is normal.", "Follow with moisturizer. Use morning and night. In the morning, finish with sunscreen."],
  "skin1004|madagascarcentellaampoule": ["After cleansing and toner, smooth a few drops over your face.", "Pat gently until it sinks in.", "Follow with moisturizer. Use morning and night. In the morning, finish with sunscreen."],
  "anua|niacinamide10txa4serum": ["After cleansing and toner, start with 1 to 2 drops and pat them in, focusing on dark spots.", "Use once a day at first. Move up to morning and night once your skin is comfortable.", "Follow with moisturizer and use SPF 30 or higher every morning."],
  "dralthea|345reliefcream": ["Use after your toner and serum.", "Smooth a small amount over your face and neck, then pat it in.", "Use morning and night. In the morning, finish with sunscreen."],
  "anua|peach77niacinessencetoner": ["After cleansing, pour a little into your palms or onto a cotton pad.", "Pat or sweep it gently over your face until it sinks in.", "Use morning and night, then follow with serum and moisturizer."],
  "cosrx|thevitaminc23serum": ["After cleansing and toner, smooth 2 to 3 drops over dry skin, avoiding contact with your eyes.", "New to vitamin C? Start every other day. Rinse it off if it burns or keeps stinging.", "Follow with moisturizer and use SPF 30 or higher in the daytime.", "Keep it in the fridge. COSRX says to use it within 2 months of opening. Turning a deeper orange is a sign of oxidation."],
  "torriden|balancefulcicaserum": ["After cleansing and toner, smooth a few drops over your face.", "Pat gently until it sinks in.", "Follow with moisturizer. Use morning and night. In the morning, finish with sunscreen."],
  "beautyofjoseon|greenplumrefreshingcleanser": ["Wet your hands and face.", "Massage the gel gently over your face, avoiding your eyes.", "Rinse with lukewarm water. For a deeper clean at night, use a cleansing oil or balm first."],
  "skin1004|madagascarcentellaporemizingfreshampoule": ["After cleansing and toner, smooth a few drops over your face.", "Pat gently until it sinks in.", "Follow with moisturizer. Use morning and night. In the morning, finish with sunscreen."],
  "roundlab|soybeannourishingcream": ["Use after your toner and serum.", "Smooth a small amount over your face and neck, then pat it in.", "Use morning and night. In the morning, finish with sunscreen."],
  "beautyofjoseon|reviveeyeserumginsengretinal": ["After toner, pump 1 to 2 times onto your ring finger.", "Pat gently under and around your eyes, without getting it in your eyes.", "New to retinal? Start with a few nights a week and build up slowly.", "Always wear sunscreen in the daytime.", "Do not use if you are pregnant or breastfeeding. It contains retinal and Beauty of Joseon advises avoiding it."],
  "beautyofjoseon|dynastycream": ["Use after your toner and serum, morning or night.", "Pat a small amount over your face and neck.", "Use less if your skin is oily or acne prone. In the morning, finish with sunscreen."],
  "beautyofjoseon|reliefsunaquafreshriceb5spf50": ["Use as the last step of your morning skincare, before makeup.", "Apply plenty to your face, neck and ears. About two finger lengths is a good guide for the face.", "Put it on 15 minutes before you go out, even on cloudy days.", "Top up every 2 hours when you are outdoors and after swimming or sweating."],
  "cosrx|lowphgoodmorninggelcleanser": ["Take off any makeup first, then wet your hands and face.", "Lather a small amount and massage over your face, avoiding your eyes and mouth.", "Rinse with warm water. Use morning and night."],
  "cosrx|fullfitpropolislightampoule": ["After cleansing and toner, smooth a few drops over your face.", "Pat gently until it sinks in.", "Follow with moisturizer. Use morning and night. In the morning, finish with sunscreen."],
  "cosrx|advancedsnail92allinonecream": ["After cleansing, toner and essence, smooth a small amount over your face, avoiding your eyes and mouth.", "Pat gently until it sinks in.", "Use morning and night. In the morning, finish with sunscreen."],
  "dralthea|345reliefcreammist": ["Close your eyes and mouth and hold the bottle at arm’s length.", "Mist lightly over your face.", "Pat it in. Use after cleansing or over makeup when your skin feels dry."],
  "dralthea|vitamincboostingserum": ["After cleansing and toner, put 2 to 3 drops on your face.", "Smooth from the centre outwards and pat until it sinks in.", "Follow with moisturizer. Use morning or night and always wear sunscreen in the daytime."],
  "laneige|bouncyfirmsleepingmask": ["Use at night, as the last step after your cream.", "Smooth an even layer over your face and let it sink in.", "Leave on overnight and rinse off in the morning.", "Start with 2 or 3 nights a week. Laneige says it can be used every night."],
  "laneige|watersleepingmask": ["Use at night, as the last step after your cream.", "Smooth an even layer over your face and let it sink in.", "Leave on overnight and rinse off in the morning.", "Laneige suggests using it once or twice a week."],
  "medicube|pdrnpinkpeptideeyecream": ["Use after toner and serum.", "Take a tiny amount on your ring finger.", "Tap gently around the eye area, without getting it in your eyes. Use morning or night."],
  "medicube|pdrnpinkpeptideserum": ["After cleansing and toner, smooth a few drops over your face.", "Pat gently until it sinks in.", "Follow with moisturizer. Use morning and night. In the morning, finish with sunscreen."],
  "medicube|collagenjellycream": ["Use as the last step of your skincare, morning and night.", "Smooth a small scoop over your face and neck.", "Massage in gentle circles, then pat until it sinks in. In the morning, finish with sunscreen."],
  "medicube|pdrnpinkcollagenvolumemultibalm": ["Use after your skincare or whenever an area feels dry.", "Glide the stick lightly over dry areas.", "Tap with your fingertips to help it melt in.", "If you are pregnant or breastfeeding, check the ingredients on the pack with your doctor or pharmacist first."],
  "haruharuwonder|blackricemoistureairyfitdailysunscreen": ["Use as the last step of your morning skincare, before makeup.", "Apply plenty to your face, neck and ears. About two finger lengths is a good guide for the face.", "Put it on 15 minutes before you go out, even on cloudy days.", "Top up every 2 hours when you are outdoors and after swimming or sweating."],
  "laneige|vitamincboostingserum": ["After cleansing and toner, smooth a few drops over your face.", "Pat gently until it sinks in.", "Follow with moisturizer. If you use it in the morning, finish with sunscreen."],
  "manyo|puresoybeancleansingmilk": ["Start with dry hands and a dry face.", "Massage 3 to 4 pumps over your face in gentle circles for about a minute, avoiding contact with your eyes.", "Add a little water, then rinse well with lukewarm water.", "For an extra fresh feel, follow with a foam cleanser."],
  "laneige|creamskincerapeptidetonermoisturizer": ["After cleansing, pour a little into your palms or onto a cotton pad.", "Pat or sweep it gently over your face until it sinks in.", "Dry skin can add a second layer. Follow with cream if you need more moisture."],
  "torriden|diveinserum": ["After cleansing and toner, smooth a few drops over slightly damp skin.", "Pat gently until it sinks in.", "Seal it in with moisturizer. Use morning and night."],
  "drjart|ceramidinskinbarriermoisturizingcream": ["Use after your toner and serum.", "Smooth a small amount over your face and neck, then pat it in.", "Use morning and night. In the morning, finish with sunscreen."],
  "roundlab|1025dokdowatergelmask": ["Cleanse and apply toner first.", "Take off the protective film and smooth the mask over your face.", "Leave on for 10 to 20 minutes, then remove it.", "Pat in what is left. No need to rinse."],
  "skin1004|madagascarcentellahyalucicasleepingpack": ["Use at night, as the last step of your skincare.", "Smooth a thin layer over your face and neck.", "Leave on overnight. SKIN1004 says it does not need washing off, so just cleanse as normal in the morning."],
  "anua|3ceramidepanthenolmoisturebarriercream": ["Use after your toner and serum.", "Smooth a small amount over your face and neck, then pat it in.", "Use morning and night. In the morning, finish with sunscreen."],
  "dralthea|147barriercream": ["Use after your toner and serum.", "Smooth a small amount over your face and neck, then pat it in.", "Use morning and night. In the morning, finish with sunscreen."],
  "laneige|waterbankbluehyaluroniccreammoisturizer": ["Use after your toner and serum.", "Smooth a small amount over your face and neck, then pat it in.", "Use morning and night. In the morning, finish with sunscreen."],
  "aestura|atobarrier365hydrocerahaampoule": ["After cleansing and toner, smooth a few drops over your face.", "Pat gently until it sinks in.", "Follow with moisturizer. Use morning and night. In the morning, finish with sunscreen."],
  "aestura|atobarrier365cream": ["Use morning and night, after your toner and serum.", "Smooth a small amount over your face. The little ceramide capsules melt as you spread it.", "Press gently into your skin. In the morning, finish with sunscreen."],
  "aestura|atobarrier365lotion": ["Use after your toner and serum.", "Smooth a small amount over your face and neck, then pat it in.", "Use morning and night. In the morning, finish with sunscreen."],
  "rhode|glazingmilkceramidefacialessence": ["Shake the bottle first.", "After cleansing, pour a generous amount into your hands.", "Press it gently over your face and neck.", "Follow with serum and moisturizer."],
  "rhode|glazingmisthydratingfacespray": ["Shake before use and close your eyes and mouth.", "Mist over your face as the first step after cleansing or as the last step after moisturizer.", "You can also use it under makeup, over makeup or whenever your skin needs a refresh."],
  "rhode|barrierrestorecreamcomfortingdailymoisturizer": ["Use after your essence and serum.", "Smooth about half a finger length over your face and neck.", "Use morning and night. In the morning, finish with sunscreen."],
  "rhode|barrierbutterintensivemoisturebalm": ["Use as the last step of your night routine.", "Warm a small amount between your fingers and press it over your face.", "You can also use it on dry spots like your hands, elbows and knees."],
  "anua|heartleafquercetinolporedeepcleansingfoam": ["Wet your face, then lather a small amount in your hands.", "Massage gently over your face, avoiding your eyes.", "Rinse well with lukewarm water and pat dry. Use morning and night."],
  "cosrx|ahabhaclarifyingtreatmenttoner": ["After cleansing, put some onto a cotton pad.", "Wipe gently over your face, avoiding your eyes and mouth. Do not rinse.", "Start with 2 or 3 nights a week, then use once a day if your skin is comfortable.", "It contains exfoliating acids, so wear SPF 30 or higher in the daytime. Skip it on broken or irritated skin."],
  "belif|thetruecreamaquabomb": ["Use after your toner and serum.", "Smooth a small amount over your face and neck, then pat it in.", "Use morning and night. In the morning, finish with sunscreen."],
  "roundlab|birchjuicemoisturizingsunscreen": ["Use as the last step of your morning skincare, before makeup.", "Apply plenty to your face, neck and ears. About two finger lengths is a good guide for the face.", "Put it on 15 minutes before you go out, even on cloudy days.", "Top up every 2 hours when you are outdoors and after swimming or sweating."],
  "mediheal|teatreeessentialmask": ["Cleanse and apply toner first.", "Smooth the sheet over your face so it sits flat.", "Leave on for 10 to 20 minutes. Take it off before it dries out.", "Pat in what is left and follow with moisturizer. No need to rinse."],
  "anua|heartleafporecontrolcleansingoil": ["Start with dry hands and a dry face.", "Massage 2 to 3 pumps over your face in gentle circles to loosen makeup and sunscreen.", "Add a little water and keep massaging until it turns milky, then rinse with warm water.", "Follow with a water based foam or gel cleanser."],
  "medicube|zeroporepad20": ["After cleansing, wipe the textured side gently over your face from the centre outwards, avoiding your eyes.", "Flip to the smooth side, wipe once more and pat in what is left.", "Start with 2 or 3 times a week, then build up if your skin is comfortable.", "The pads contain AHA and BHA, so avoid using other strong acids at the same time and wear sunscreen in the daytime."],
  "rhode|pineapplerefreshpgadailycleanser": ["Wet your face and hands.", "Rub a small amount between your hands until it lathers, then massage over your face.", "Rinse with warm water. Use morning and night.", "If you wear waterproof makeup, use a cleansing oil first.", "Do not use if you are allergic to pineapple, because it contains real pineapple extract."],
  "rhode|peptideglazingfluiddewygelserum": ["After cleansing and essence, press 2 to 3 pumps over your face and neck.", "Let it sink in.", "Follow with moisturizer. In the morning, finish with sunscreen."],
  "dralthea|greenreliefaminogelcleanser": ["Wet your face, then lather a small amount in your hands.", "Massage gently over your face, avoiding your eyes.", "Rinse well with lukewarm water and pat dry. Use morning and night."],
  "mixsoon|centellaasiaticatoner": ["After cleansing, pour a little into your palms or onto a cotton pad.", "Pat or sweep it gently over your face until it sinks in.", "Use morning and night, then follow with serum and moisturizer."],
  "drjart|cicapairintensivesoothingrepairgelcream": ["Use after your toner and serum.", "Smooth a small amount over your face and neck, then pat it in.", "Use morning and night. In the morning, finish with sunscreen."],
  "roundlab|birchjuicemoisturizingcream": ["Use after your toner and serum.", "Smooth a small amount over your face and neck, then pat it in.", "Use morning and night. In the morning, finish with sunscreen."],
  "mediheal|madecassosideessentialmask": ["Cleanse and apply toner first.", "Smooth the sheet over your face so it sits flat.", "Leave on for 10 to 20 minutes. Take it off before it dries out.", "Pat in what is left and follow with moisturizer. No need to rinse."],
  "skin1004|madagascarcentellalightcleansingoil": ["Start with dry hands and a dry face.", "Massage a few pumps over your face in gentle circles to loosen makeup and sunscreen.", "Add a little water and keep massaging until it turns milky, then rinse.", "Follow with a gentle foam or gel cleanser."],
  "skin1004|madagascarcentellaampoulefoam": ["Wet your face, then lather a small amount in your hands.", "Massage gently over your face, avoiding your eyes.", "Rinse well with lukewarm water and pat dry. Use morning and night."],
  "skin1004|madagascarcentellasoothingcream": ["Use as the last step of your skincare.", "Smooth a small amount over your face.", "Press gently with both palms until it sinks in. In the morning, finish with sunscreen."],
  "anua|heartleaf77soothingtoner": ["After cleansing, pour a little into your palms or onto a cotton pad.", "Pat or sweep it gently over your face until it sinks in.", "Use morning and night, then follow with serum and moisturizer."],
  "aestura|atobarrier365gentlefoamingcleanser": ["Wet your face.", "Massage a small amount gently over your skin, avoiding your eyes.", "Rinse well with lukewarm water and pat dry."],
  "aestura|atobarrier365hydrosoothingcream": ["Use morning and night, after your toner and serum.", "Smooth a small amount over your face. The little ceramide capsules melt as you spread it.", "Press gently into your skin. In the morning, finish with sunscreen."],
  "drjart|ceramidincream": ["Use after your toner and serum.", "Smooth a small amount over your face and neck, then pat it in.", "Use morning and night. In the morning, finish with sunscreen."],
  "drjart|cicapairgelcream": ["Use after your toner and serum.", "Smooth a small amount over your face and neck, then pat it in.", "Use morning and night. In the morning, finish with sunscreen."],
  "laneige|neocushion": ["Apply sunscreen first and let it settle.", "Press the puff lightly onto the cushion to pick up a little product.", "Tap it over your face from the centre outwards, adding a second thin layer where you need it.", "Do not rely on the SPF in makeup alone for sun protection."],
  "hudabeauty|fauxfilterluminousmattefoundation": ["Start with moisturizer and sunscreen and let them settle.", "Dot a small amount on your cheeks, forehead, nose and chin.", "Blend outwards with a brush, damp sponge or clean fingers.", "Build thin layers only where you want more coverage."],
  "mac|studiofixfluidspf15": ["Start with moisturizer and sunscreen and let them settle.", "Dot a small amount on your cheeks, forehead, nose and chin.", "Blend outwards with a brush, damp sponge or clean fingers.", "Build thin layers where you need them. Wear your own sunscreen underneath, because the SPF 15 alone is not enough."],
  "elf|flawlessfinishfoundation": ["Start with moisturizer and sunscreen and let them settle.", "Dot a small amount on your cheeks, forehead, nose and chin.", "Blend outwards with a brush, damp sponge or clean fingers.", "Build thin layers only where you want more coverage."],
  "peripera|filterfitmilktoneupcushion": ["Apply sunscreen first and let it settle.", "Press the puff lightly onto the cushion to pick up a little product.", "Tap it over your face from the centre outwards, adding a second thin layer where you need it.", "Do not rely on the SPF in makeup alone for sun protection."],
  "laneige|neocushionglow": ["Apply sunscreen first and let it settle.", "Press the puff lightly onto the cushion to pick up a little product.", "Tap it over your face from the centre outwards, adding a second thin layer where you need it.", "Do not rely on the SPF in makeup alone for sun protection."],
  "elf|haloglowliquidfilter": ["Wear it alone for a soft glow or under foundation as a base.", "Mix a few drops into your foundation for a dewy finish.", "Or dab it on the high points of your face, such as your cheekbones and the bridge of your nose and blend."],
  "rhode|peptideliptint": ["Swipe onto clean lips, day or night.", "Wear one layer for a sheer tint or add more for extra colour and shine.", "It contains fragrance, so patch test first if you are sensitive to it."],
  "rarebeauty|positivelightluminizinglipgloss": ["Apply straight onto clean lips, starting from the centre.", "Wear it alone or over lipstick or tint.", "Top up through the day whenever you like."],
  "laneige|lipglowybalm": ["Apply straight onto clean lips, starting from the centre.", "Wear it alone or over lipstick or tint.", "Reapply whenever your lips feel dry."],
  "romnd|glastingmeltingbalm": ["Apply straight onto clean lips, starting from the centre.", "Wear it alone or over lipstick or tint.", "Add another layer for more colour and shine."],
  "hudabeauty|silkbalm": ["Apply straight onto clean lips, starting from the centre.", "Wear it alone or over lipstick or tint.", "Reapply whenever your lips feel dry."],
  "mac|lipglass": ["Apply straight onto clean lips, starting from the centre.", "Wear it alone or over lipstick or tint.", "A little goes a long way, so start with a thin layer."],
  "elf|lipplumpinggloss": ["Apply straight onto clean lips, starting from the centre.", "Wear it alone or over lipstick or tint.", "You may feel a light tingle. Wipe it off if it burns or stings."],
  "romnd|thejuicylastingtint": ["Start with clean lips. If they are dry, use balm first and blot.", "Apply from the centre of your lips and spread outwards.", "Let it sit for a minute to set. Add another layer for a deeper colour."],
  "romnd|dewyfulwatertint": ["Start with clean lips. If they are dry, use balm first and blot.", "Apply from the centre of your lips and spread outwards.", "Blend with a fingertip for a soft look or layer for more colour."],
  "peripera|inkmoodglowytint": ["Start with clean lips. If they are dry, use balm first and blot.", "Apply from the centre of your lips and spread outwards.", "Let it sit for a minute to set. Add another layer for more shine and colour."],
  "laneige|glazecrazetintedlipserum": ["Apply straight onto clean lips, starting from the centre.", "Wear it alone or over lipstick or tint.", "You may feel a light tingle. Wipe it off if it burns or stings."],
  "laneige|lipsleepingmask": ["Use at night, as the last step of your routine.", "Apply a generous layer to clean lips.", "Leave on overnight and wipe off what is left in the morning."],
  "mac|retromattelipstickrubywoo": ["Start with smooth lips. If they are dry, use balm first and blot.", "Apply from the centre of your lips out to the corners.", "It is a very dry matte, so a lip liner helps keep the edges neat. Blot and add a second layer for longer wear."],
  "hudabeauty|powerbulletmattelipstick": ["Start with smooth lips. If they are dry, use balm first and blot.", "Apply from the centre of your lips out to the corners.", "Blot with tissue and add a second layer for longer wear."],
  "peripera|inkvelvet": ["Start with clean lips. If they are dry, use balm first and blot.", "Apply from the centre of your lips and spread outwards.", "Blend the edges with a fingertip for a soft look or fill in your lips fully for bold colour."],
  "romnd|zeromattelipstick": ["Start with smooth lips. If they are dry, use balm first and blot.", "Apply from the centre of your lips out to the corners.", "For a softer look, dab it on with a fingertip."],
  "elf|velvetmattelipstick": ["Start with smooth lips. If they are dry, use balm first and blot.", "Apply from the centre of your lips out to the corners.", "Blot with tissue and add a second layer for longer wear."],
  "mac|lustreglasslipstick": ["Start with smooth lips. If they are dry, use balm first and blot.", "Apply from the centre of your lips out to the corners.", "Add layers for more colour. It is sheer, so you can top up without a mirror."],
  "romnd|zerovelvettint": ["Start with clean lips. If they are dry, use balm first and blot.", "Apply from the centre of your lips and spread outwards.", "Blend the edges with a fingertip for a soft, blurred look."],
  "romnd|blurfudgetint": ["Start with clean lips. If they are dry, use balm first and blot.", "Apply from the centre of your lips and spread outwards.", "Blur the edges with a fingertip or layer for stronger colour."],
  "peripera|inkairyvelvet": ["Start with clean lips. If they are dry, use balm first and blot.", "Apply from the centre of your lips and spread outwards.", "Blend the edges with a fingertip for a soft, airy look."],
  "rarebeauty|perfectstrokeslongweargeleyeliner": ["Twist up only what you need, because the pencil does not go back down.", "Glide along your lash line or waterline, starting from the inner corner.", "For a smoky look, smudge it straight away before it sets. Do one eye at a time.", "To sharpen, pull the sharpener out of the bottom.", "Do not share eye makeup and stop using it if your eyes get irritated or infected."],
  "mac|liquidlast24hourwaterproofliner": ["Start with clean, dry eyelids.", "Draw along your lash line, with a small upward flick at the outer corner.", "Let it dry fully before blinking. Take it off with an eye makeup remover or cleansing oil.", "Do not share eye makeup and stop using it if your eyes get irritated or infected."],
  "hudabeauty|lifeliner": ["Use the pencil end along your lashes for soft definition.", "For the liquid end, wipe the extra off the brush first. Draw the wing up from the outer corner, then work inwards along your lash line.", "Let it dry for about 60 seconds. Thicker lines take longer.", "Do not share eye makeup and stop using it if your eyes get irritated or infected."],
  "peripera|inkthinbrushliner": ["Start with clean, dry eyelids.", "Draw along your upper lash line in short strokes, then join them up. Flick outwards for a wing.", "Let it dry for a few seconds before you open your eyes fully.", "Do not share eye makeup and stop using it if your eyes get irritated or infected."],
  "elf|h2oproofeyelinerpen": ["Start with clean, dry eyelids.", "Draw along your upper lash line in short strokes, then join them up. Flick outwards for a wing.", "Let it dry for a few seconds. Take it off with an oil based or waterproof remover.", "Do not share eye makeup and stop using it if your eyes get irritated or infected."],
  "laneige|edgedefiningeyeliner": ["Start with clean, dry eyelids.", "Draw along your upper lash line in short strokes, then join them up. Flick outwards for a wing.", "Let it dry for a few seconds before you open your eyes fully.", "Do not share eye makeup and stop using it if your eyes get irritated or infected."],
  "mac|stackmascara": ["Wipe the extra off the wand. Do not pump it in the tube, because that dries the mascara out.", "Hold the wand flat and zigzag from the roots to the tips.", "Add more coats until you have the volume you want.", "Do not add water if it dries out. It is best to replace mascara about 3 months after opening and never share it."],
  "hudabeauty|legitlashesmascara": ["Start with the Volume side. Zigzag from the roots to the tips and build it up.", "While your lashes are still wet, add a few coats of the Curl and Length side.", "Use the Curl and Length side on your bottom lashes.", "Do not add water if it dries out. It is best to replace mascara about 3 months after opening and never share it."],
  "peripera|inkallblackcara": ["Curl your lashes first if you like.", "Place the brush at the roots and wiggle it up to the tips.", "Add a second coat while the first is still soft.", "Do not add water if it dries out. It is best to replace mascara about 3 months after opening and never share it."],
  "elf|lashitloudmascara": ["Curl your lashes first if you like.", "Place the brush at the roots and wiggle it up to the tips.", "Add a second coat while the first is still soft.", "Do not add water if it dries out. It is best to replace mascara about 3 months after opening and never share it."],
  "romnd|hanallfixmascara": ["Curl your lashes first if you like.", "Place the brush at the roots and wiggle it up to the tips.", "Use the tip of the brush for small corner lashes.", "Do not add water if it dries out. It is best to replace mascara about 3 months after opening and never share it."],
  "mac|eyebrowsstyler": ["Brush your brows into shape.", "Fill gaps with short, light strokes that follow the direction of your hair.", "Twist up only a little at a time so the fine tip does not snap."],
  "hudabeauty|bombbrowsmicroshadebrowpencil": ["Brush your brows into shape.", "Fill gaps with short, light strokes that follow the direction of your hair.", "Blend with the spoolie end."],
  "peripera|speedyskinnybrow": ["Brush your brows into shape.", "Fill gaps with short, light strokes that follow the direction of your hair.", "Soften the strokes with a clean spoolie brush."],
  "elf|instantliftbrowpencil": ["Brush your brows into shape.", "Fill gaps with short, light strokes that follow the direction of your hair.", "Blend with the brush end."],
  "romnd|hanallsharpbrow": ["Brush your brows into shape.", "Fill gaps with short, light strokes that follow the direction of your hair.", "Soften the strokes with a clean spoolie brush."],
  "hudabeauty|thenewnudeeyeshadowpalette": ["Sweep a light matte shade over your eyelids as a base.", "Blend a medium shade into the crease, then a deeper one along the lash line.", "Press shimmer shades onto the centre of the lid with a fingertip.", "Tap off extra powder before each step to avoid fallout. Do not share eye makeup and stop using it if your eyes get irritated or infected."],
  "hudabeauty|rosegoldpaletteremastered": ["Sweep a light matte shade over your eyelids as a base.", "Blend a medium shade into the crease, then a deeper one along the lash line.", "Press shimmer shades onto the centre of the lid with a fingertip.", "Tap off extra powder before each step to avoid fallout. Do not share eye makeup and stop using it if your eyes get irritated or infected."],
  "mac|ambertimesnineeyeshadowpalette": ["Sweep a light matte shade over your eyelids as a base.", "Blend a medium shade into the crease, then a deeper one along the lash line.", "Press shimmer shades onto the centre of the lid with a fingertip.", "Tap off extra powder before each step to avoid fallout. Do not share eye makeup and stop using it if your eyes get irritated or infected."],
  "elf|bitesizeeyeshadowrosewater": ["Sweep a light matte shade over your eyelids as a base.", "Blend a medium shade into the crease, then a deeper one along the lash line.", "Press shimmer shades onto the centre of the lid with a fingertip.", "Tap off extra powder before each step to avoid fallout. Do not share eye makeup and stop using it if your eyes get irritated or infected."],
  "romnd|betterthanpalette": ["Sweep a light matte shade over your eyelids as a base.", "Blend a medium shade into the crease, then a deeper one along the lash line.", "Press shimmer shades onto the centre of the lid with a fingertip.", "Tap off extra powder before each step to avoid fallout. Do not share eye makeup and stop using it if your eyes get irritated or infected."],
  "rhode|pocketblush": ["Tap onto your cheeks with your finger or a brush.", "Build up the colour a little at a time.", "You can use it on your lips too. Keep it away from your eye area."],
  "rarebeauty|softpinchliquidblush": ["Wipe extra product off the applicator first, because it is very strong in colour.", "Place 1 to 2 small dots on each cheek.", "Pat with your fingertips or a brush to blend.", "For more control, dot it on the back of your hand first."],
  "rarebeauty|softpinchluminouspowderblush": ["Swirl a soft brush lightly over the powder and tap off the extra.", "Smile and sweep it over your cheeks, blending up towards your temples.", "Use after foundation and setting powder."],
  "rarebeauty|softpinchmattebouncyblush": ["Start with moisturized skin.", "Press a fingertip or brush lightly into the blush and tap it onto your cheeks.", "Blend the edges, then build up in thin layers."],
  "romnd|betterthancheek": ["Swirl a soft brush lightly over the powder and tap off the extra.", "Sweep over your cheeks, blending up towards your temples.", "Use after foundation and setting powder. Layer for more colour."],
  "laneige|neoessentialblurringfinishpowder": ["Apply after foundation and concealer.", "Pick up a little powder with a brush or puff and tap off the extra.", "Press over areas that get shiny, such as your nose and forehead.", "Sweep lightly over the rest of your face."],
  "hudabeauty|easybakeloosebakingsettingpowder": ["Apply after foundation and concealer.", "To bake, press a generous layer under your eyes and on your T zone, smile lines and chin.", "Leave it for 3 to 5 minutes, then gently dust off the extra.", "To simply set your makeup, sweep on a thin layer instead. Tap gently and avoid breathing the powder in."],
  "rarebeauty|positivelightundereyebrightener": ["Use on bare skin or over concealer.", "Dot 2 to 4 small dots under each eye with the metal tip.", "Tap with a fingertip or brush to blend. Add more only if you need it."],
  "rhode|pocketbronze": ["Pick up a little with your finger or a brush.", "Tap onto your forehead, cheeks, nose and jaw.", "Blend and build up in thin layers."],
  "rarebeauty|warmwisheseffortlessbronzerstick": ["Glide the stick lightly along your cheekbones, forehead and jaw.", "Blend upwards with a brush, sponge or fingertips.", "Build up in thin layers. Use before powder."],
  "rarebeauty|softpinchliquidcontour": ["Place a few small dots under your cheekbones, along your jaw and at your hairline.", "Blend upwards with a brush or sponge until there are no hard lines.", "Start with less than you think you need."],
  "rarebeauty|positivelightsilkytouchhighlighter": ["Sweep a small brush lightly over the powder.", "Brush onto the high points of your face, such as your cheekbones, brow bone, bridge of your nose and above your lips.", "Start light, because less is more.", "You can use it on your eyelids too, except the shade Reveal, which must not be used around the eyes."],
  "rhode|peptideliptreatment": ["Apply to clean lips whenever they feel dry.", "Wear it alone or over lip colour for shine.", "Add a thicker layer at bedtime for extra care."],
  "rarebeauty|stayvulnerableglossylipbalm": ["Apply straight onto clean lips.", "Wear it alone or over lip colour for shine.", "Reapply whenever your lips feel dry."],
  "rarebeauty|softpinchtintedlipoil": ["Swipe over bare lips.", "Wear one layer for a soft wash of colour or add more for a bolder look.", "For a fuller look, line your lips first."],
  "rarebeauty|liquidtouchfoundationbrush": ["Dot foundation or cream products onto your face.", "Buff in small circles, working outwards from the centre.", "Use the pointed tip around your nose and eyes.", "Wash it regularly with gentle soap and let it dry flat."],
  "rarebeauty|lashbrowessentialsset": ["Mascara: wiggle the brush from the roots of your lashes to the tips.", "Brow gel: brush in short upward strokes, following the way your hair grows.", "Do not share eye makeup and stop using it if your eyes get irritated or infected."],
  "rhode|lipcase": ["Choose the case that matches your exact iPhone model.", "Press your phone in, one corner at a time.", "Slide your Rhode Peptide lip product into the holder on the back."],
  "rhode|snaponlipcase": ["Check your phone model with us before you order.", "Snap the case onto your phone.", "Slide your Rhode Peptide lip product into the holder."]
};

const dec = s => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, '\u2019').replace(/&amp;/g, '&');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const NAMES = /Hyalu-Cica|Aqua-Fresh|CERA-HA|24-Hour|Bite-Size|Snap-on|Alpha-Arbutin|1,2-Hexanediol|Hexapeptide-8|tripeptide-1|Coco-Glycerides|Polyglyceryl-2/g;
const plain = s => s.replace(/, (and|or)\b/g, ' $1').replace(NAMES, m => m.replace('-', '\u0001')).replace(/[-\u2010-\u2015]/g, ' ').replace(/\u0001/g, '-').replace(/ {2,}/g, ' ');
const text = s => plain(dec(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim());
const slug = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/%/g, ' percent ').replace(/['\u2019.]/g, '').replace('rom and nd', 'romand').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const key = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const brandName = b => ({ roundlab: 'Round Lab', elfcosmetics: 'e.l.f.', romnd: 'Rom&nd' })[key(b)] || b;
const lkr = n => 'LKR ' + Number(n).toLocaleString('en-US');
const ld = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
const cut = (s, n) => s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[ ,.;:]+$/, '') + '\u2026';
const pick = (h, re) => { const m = h.match(re); return m ? m[1] : ''; };

function readShop(html) {
  const products = new Map(), pages = new Map();
  let cur = null;
  for (const line of html.split('\n')) {
    const pg = line.match(/<main id="([^"]+)"/);
    if (pg) { cur = pg[1]; if (!pages.has(cur)) pages.set(cur, []); }
    const m = line.match(/<div class="product-display-card" data-id="([^"]+)" data-name="([^"]*)" data-brand="([^"]*)" data-price="(\d+)"/);
    if (!m) continue;
    const brand = brandName(dec(m[3])), name = dec(m[2]), k = key(brand) + '|' + key(name);
    if (!products.has(k)) {
      const meta = [...line.matchAll(/<div class="meta-item"><span>(.*?)<\/span><strong>(.*?)<\/strong>/g)].map(x => [text(x[1]), text(x[2])]);
      products.set(k, {
        id: m[1], name, brand, price: Number(m[4]), meta,
        size: (meta.find(x => x[0] === 'Volume') || [])[1] || '',
        desc: text(pick(line, /<p class="description">(.*?)<\/p>/)),
        ing: text(pick(line, /<p class="ingredients">(.*?)<\/p>/)).replace(/^Key ingredients:\s*/i, ''),
        texture: text(pick(line, /<div class="texture-text"><h4>Texture<\/h4><p>(.*?)<\/p>/)),
        imgs: [...line.matchAll(/<img class="product-photo"[^>]*?src="([^"]+)"/g)].map(x => '/' + x[1].replace(/^\//, '')),
        makeup: false
      });
    }
    const p = products.get(k);
    if (cur && /makeup|^products-brand-/.test(cur)) p.makeup = true;
    if (cur && !pages.get(cur).includes(p)) pages.get(cur).push(p);
  }
  const used = new Set();
  for (const p of products.values()) {
    let s = slug(p.brand + ' ' + p.name), base = s, i = 2;
    while (used.has(s)) s = base + '-' + i++;
    used.add(s); p.url = '/products/' + s + '.html';
  }
  return { products: [...products.values()], pages };
}

const CSS = `:root{--bg:#e8e6e1;--ink:#1d1d1f;--muted:#5f5f64;--pink:#ffb3c1;--rule:#ece9e4;--tint:#faf7f4;--serif:'Playfair Display',Georgia,serif;--sans:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif}
*{margin:0;padding:0;box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{background:var(--bg);color:var(--ink);font:15px/1.7 var(--sans);-webkit-font-smoothing:antialiased;padding:0 16px}
a{color:inherit}.w{max-width:960px;margin:0 auto}
header{display:flex;justify-content:space-between;align-items:baseline;padding:22px 4px}
.logo{font:italic 400 34px/1 var(--serif);text-decoration:none;position:relative}.logo i{position:relative;font-style:inherit}
.logo i::after{content:"";position:absolute;left:50%;top:.13em;width:.24em;height:.24em;background:var(--pink);border-radius:0 50% 50% 50%;transform:translateX(-20%) rotate(45deg)}
.back{font-size:13px;text-decoration:none}
.crumb{font-size:13px;color:var(--muted);margin:0 4px 14px}
.doc{background:#fff;border-radius:24px;padding:36px;box-shadow:0 10px 40px rgba(0,0,0,.04)}
h1{font:600 32px/1.2 var(--serif)}h2{font:600 21px/1.3 var(--serif);margin:30px 0 10px}
.p{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:36px;align-items:start}
.ph{display:flex;gap:10px}.ph img{width:100%;height:auto;min-width:0;flex:1;border-radius:18px;background:var(--tint)}
.br{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin-bottom:6px;display:block}
.pr{font-size:24px;font-weight:600;margin:14px 0 2px}.sm{font-size:13px;color:var(--muted)}
.buy{display:block;text-align:center;background:var(--ink);color:#fff;text-decoration:none;border-radius:999px;padding:14px 24px;font-weight:500;margin:18px 0 8px}
dl{display:grid;grid-template-columns:auto 1fr;gap:6px 18px;font-size:14px}dt{color:var(--muted)}
.how{padding-left:20px;margin-bottom:12px}.how li{margin-bottom:7px;padding-left:4px}
.intro{max-width:64ch;margin-top:12px}
.g{list-style:none;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:22px 16px;margin-top:20px}
.g a{text-decoration:none;display:block}.g img,.g .no{display:block;width:100%;height:auto;aspect-ratio:3/4;object-fit:cover;border-radius:16px;background:var(--tint)}
.g .no{display:flex;align-items:center;justify-content:center;font:italic 18px var(--serif);color:var(--muted)}
.g b{display:block;font-weight:500;font-size:14px;line-height:1.4;margin-top:8px}.g span{font-size:13px;color:var(--muted)}
.links{display:flex;flex-wrap:wrap;gap:8px;list-style:none;margin-top:8px}.links a{display:block;background:var(--tint);border-radius:999px;padding:8px 14px;font-size:13px;text-decoration:none}
footer{text-align:center;font-size:13px;padding:28px 0 48px}footer a{margin:0 9px;text-decoration:none;line-height:2.2}
@media(max-width:700px){.doc{padding:24px 18px;border-radius:20px}.p{grid-template-columns:1fr;gap:22px}h1{font-size:26px}.g{grid-template-columns:repeat(2,minmax(0,1fr))}}`;

function shell({ title, desc, url, image, body, data }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<meta name="robots" content="max-image-preview:large">
<meta property="og:site_name" content="Newria">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}${esc(image || '/images/newria-homepage.jpg')}">
<link rel="icon" href="/favicon.ico?v=2" sizes="any">
<link rel="icon" href="/favicon-192.png?v=2" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="/favicon-192.png?v=2">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=Playfair+Display:ital,wght@0,400;0,600;1,400&amp;display=swap" rel="stylesheet">
<style>${CSS}</style>
${data.map(ld).join('\n')}
</head>
<body><div class="w">
<header><a class="logo" href="/" aria-label="Newria home">Newr<i>\u0131</i>a</a><a class="back" href="/">&larr; Back to shop</a></header>
${body}
<footer><a href="/shop/korean-skincare.html">Korean skincare</a> <a href="/shop/makeup.html">Makeup</a> <a href="/shop/brands.html">Brands</a> <a href="/faq.html">FAQ</a> <a href="/shipping.html">Shipping</a> <a href="/returns.html">Returns</a> <a href="/authenticity.html">Authenticity</a><p class="sm">&copy; Newria</p></footer>
</div></body>
</html>
`;
}

const crumbs = list => ({
  html: '<p class="crumb">' + list.map((c, i) => i < list.length - 1 ? `<a href="${c[1]}">${esc(c[0])}</a>` : esc(c[0])).join(' / ') + '</p>',
  data: { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: SITE + c[1] })) }
});
const grid = list => '<ul class="g">' + list.map(p => `<li><a href="${p.url}">${p.imgs[0] ? `<img src="${esc(p.imgs[0])}" alt="${esc(p.brand + ' ' + p.name)}" width="720" height="960" loading="lazy">` : `<div class="no">${esc(p.brand)}</div>`}<b>${esc(p.name)}</b><span>${esc(p.brand)} &middot; ${lkr(p.price)}</span></a></li>`).join('') + '</ul>';

export function build(pub = PUB) {
  const { products, pages } = readShop(fs.readFileSync(path.join(pub, 'index.html'), 'utf8'));
  if (products.length < 10) throw new Error('only ' + products.length + ' products found');
  const out = new Map(), brands = new Map();
  for (const p of products) {
    const k = key(p.brand);
    if (!brands.has(k)) brands.set(k, { name: p.brand, url: '/brands/' + slug(p.brand) + '.html', items: [], korean: KOREAN.has(k) });
    brands.get(k).items.push(p); p.b = brands.get(k);
  }
  const cats = CATS.map(([id, s, name, intro]) => ({ id, name, intro, url: '/shop/' + s + '.html', items: pages.get(id) || [] })).filter(c => c.items.length > 1);
  const hub = { skin: ['Korean Skincare', '/shop/korean-skincare.html'], make: ['Makeup', '/shop/makeup.html'] };

  for (const p of products) {
    const full = p.brand + ' ' + p.name, up = p.makeup ? hub.make : (p.b.korean ? hub.skin : ['Brands', '/shop/brands.html']);
    const c = crumbs([['Newria', '/'], up, [p.brand, p.b.url], [p.name, p.url]]);
    const inCats = cats.filter(x => x.items.includes(p)), how = HOW[key(p.brand) + '|' + key(p.name)];
    const more = [...p.b.items, ...inCats.flatMap(x => x.items)].filter((x, i, a) => x !== p && a.indexOf(x) === i).slice(0, 4);
    const product = { '@context': 'https://schema.org', '@type': 'Product', name: full, description: p.desc, sku: p.id, brand: { '@type': 'Brand', name: p.brand },
      offers: { '@type': 'Offer', url: SITE + p.url, priceCurrency: 'LKR', price: p.price, itemCondition: 'https://schema.org/NewCondition', seller: { '@type': 'Organization', name: 'Newria' } } };
    if (p.imgs.length) product.image = p.imgs.map(x => SITE + x);
    const long = full + ' Price in Sri Lanka | Newria';
    out.set(p.url, shell({
      title: long.length <= 70 ? long : full + ' | Newria Sri Lanka', url: p.url, image: p.imgs[0], data: [product, c.data],
      desc: cut(`Buy ${full}${p.size ? ' (' + p.size + ')' : ''} in Sri Lanka for ${lkr(p.price)}. ${p.desc}`, 158),
      body: c.html + `<main class="doc"><div class="p">${p.imgs.length ? `<div class="ph">${p.imgs.slice(0, 2).map((x, i) => `<img src="${esc(x)}" alt="${esc(full)} ${i ? 'back' : 'front'}" width="720" height="960">`).join('')}</div>` : `<div class="g"><div class="no" style="grid-column:1/-1;aspect-ratio:16/9">${esc(p.brand)}</div></div>`}
<div><a class="br" href="${p.b.url}">${esc(p.brand)}</a><h1>${esc(p.name)}</h1>
<p class="pr">${lkr(p.price)}</p><p class="sm">${p.size ? 'Price for ' + esc(p.size) + '. ' : ''}Other sizes or shades may be priced differently.</p>
<a class="buy" href="/?p=${encodeURIComponent(p.id)}">See stock and buy</a><p class="sm">Delivery across Sri Lanka: 1 to 3 working days in Colombo and suburbs, 3 to 5 outside Colombo. <a href="/shipping.html">Delivery details</a></p>
<h2>About this product</h2><p>${esc(p.desc)}</p></div></div>
<h2>Details</h2><dl>${p.meta.map(x => `<dt>${esc(x[0] === 'Volume' ? 'Size' : x[0])}</dt><dd>${esc(x[1])}</dd>`).join('')}${p.texture ? `<dt>Texture</dt><dd>${esc(p.texture)}</dd>` : ''}${p.ing ? `<dt>Key ingredients</dt><dd>${esc(p.ing)}</dd>` : ''}</dl>
${how ? `<h2>How to use</h2><ol class="how">${how.map(x => `<li>${esc(x)}</li>`).join('')}</ol><p class="sm">Always follow the directions on your pack. Stop using it if your skin reacts badly.</p>` : ''}
${more.length ? '<h2>You may also like</h2>' + grid(more) : ''}
<h2>Browse more</h2><ul class="links"><li><a href="${p.b.url}">All ${esc(p.brand)}</a></li>${inCats.map(x => `<li><a href="${x.url}">${esc(x.name)}</a></li>`).join('')}</ul></main>`
    }));
  }

  const listPage = (url, h1, title, desc, intro, items, trail, extra = '') => {
    const c = crumbs([['Newria', '/'], ...trail, [h1, url]]);
    out.set(url, shell({ title, desc: cut(desc, 158), url, image: (items.find(p => p.imgs[0]) || { imgs: [] }).imgs[0],
      data: [c.data, { '@context': 'https://schema.org', '@type': 'ItemList', name: h1, itemListElement: items.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + p.url })) }],
      body: c.html + `<main class="doc"><h1>${esc(h1)}</h1><p class="intro">${esc(intro)}</p>${extra}${grid(items)}</main>` }));
  };
  const chips = (h, list) => `<h2>${h}</h2><ul class="links">${list.map(x => `<li><a href="${x.url}">${esc(x.name)}</a></li>`).join('')}</ul>`;
  const all = [...brands.values()].sort((a, b) => a.name.localeCompare(b.name));
  const isMake = c => c.items.filter(p => p.makeup).length > c.items.length / 2;

  for (const b of all) {
    const names = b.items.slice(0, 3).map(p => p.name).join(', ');
    listPage(b.url, `${b.name} in Sri Lanka`, `${b.name} Sri Lanka: Prices and Products | Newria`, `Shop ${b.name} in Sri Lanka at Newria. ${names} and more, with prices in LKR and delivery across Sri Lanka.`,
      `Browse the ${b.name} products we list at Newria, with prices in Sri Lankan rupees. Open a product to see its key ingredients, texture and size.`, b.items, [['Brands', '/shop/brands.html']]);
  }
  for (const c of cats) {
    const mk = isMake(c), lo = Math.min(...c.items.map(p => p.price));
    listPage(c.url, `${c.name} in Sri Lanka`, `${c.name} in Sri Lanka | Newria`, `Shop ${c.name.toLowerCase()} in Sri Lanka from ${lkr(lo)}. ${c.intro}`, c.intro, c.items, [mk ? hub.make : ['Skincare', hub.skin[1]]]);
  }
  const ks = products.filter(p => !p.makeup && p.b.korean), mk = products.filter(p => p.makeup);
  listPage(hub.skin[1], 'Korean Skincare in Sri Lanka', 'Korean Skincare in Sri Lanka: Shop Online | Newria',
    'Shop Korean skincare online in Sri Lanka. COSRX, Beauty of Joseon, Anua, SKIN1004, Laneige, Medicube and more, with prices in LKR and delivery across the island.',
    'Cleansers, toners, serums, creams and sunscreens from popular Korean brands, delivered across Sri Lanka. New to K beauty? Start simple: a gentle cleanser, a moisturizer and a sunscreen, then add a toner or serum once your skin is used to them.',
    ks, [], chips('Shop by type', cats.filter(c => !isMake(c))) + chips('Shop by brand', all.filter(b => b.korean && b.items.some(p => !p.makeup))) + '<h2>All Korean skincare</h2>');
  listPage(hub.make[1], 'Makeup in Sri Lanka', 'Makeup in Sri Lanka: Shop Online | Newria',
    'Shop makeup online in Sri Lanka. MAC, Huda Beauty, Rare Beauty, e.l.f., Rom&nd, Peripera and more, with prices in LKR and delivery across the island.',
    'Lip tints, foundation, blush, mascara and palettes from Korean and international brands, delivered across Sri Lanka.',
    mk, [], chips('Shop by type', cats.filter(isMake)) + chips('Shop by brand', all.filter(b => b.items.some(p => p.makeup))) + '<h2>All makeup</h2>');
  {
    const c = crumbs([['Newria', '/'], ['Brands', '/shop/brands.html']]);
    out.set('/shop/brands.html', shell({ title: 'Skincare and Makeup Brands in Sri Lanka | Newria', url: '/shop/brands.html', data: [c.data],
      desc: 'All the Korean skincare and makeup brands at Newria, with prices in LKR and delivery across Sri Lanka.',
      body: c.html + `<main class="doc"><h1>Our brands</h1>${chips('Korean brands', all.filter(b => b.korean))}${chips('More brands', all.filter(b => !b.korean))}</main>` }));
  }

  /* never touch a folder this file did not make */
  const mine = d => path.join(pub, d, '.made-by-seo-pages');
  for (const d of ['products', 'brands', 'shop']) if (fs.existsSync(path.join(pub, d)) && !fs.existsSync(mine(d))) throw new Error('public/' + d + ' already exists');
  for (const d of ['products', 'brands', 'shop']) { fs.rmSync(path.join(pub, d), { recursive: true, force: true }); fs.mkdirSync(path.join(pub, d), { recursive: true }); fs.writeFileSync(mine(d), ''); }
  for (const [u, h] of out) fs.writeFileSync(path.join(pub, u), h);
  const fixed = ['/', '/faq.html', '/shipping.html', '/returns.html', '/authenticity.html', '/terms.html', '/privacy.html'].filter(u => u === '/' || fs.existsSync(path.join(pub, u)));
  fs.writeFileSync(path.join(pub, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [...fixed, ...out.keys()].map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n') + '\n</urlset>\n');
  fs.writeFileSync(path.join(pub, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  return { products: products.length, brands: brands.size, categories: cats.length, pages: out.size };
}

try { const r = build(); console.log('Google pages ready:', JSON.stringify(r)); }
catch (e) { console.error('Google pages skipped:', e.message); }
