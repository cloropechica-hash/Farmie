# Harvest Haven — Game Design Document (GDD)

## Game Overview

**Genre:** 2D Farming Simulation
**Platform:** PC / Mobile / Browser
**Art Style:** Colorful stylized 2D (similar atmosphere to classic social farming games)
**Core Loop:** Plant → Wait/Grow → Harvest → Earn GP/EXP → Upgrade → Expand Farm → Unlock Crops & Systems

---

# 1. Core Gameplay Loop

```text
Buy Seeds
   ↓
Plant Crops
   ↓
Water / Maintain
   ↓
Wait for Growth Timer
   ↓
Harvest Crops
   ↓
Earn GP + EXP
   ↓
Level Up / Upgrade Equipment
   ↓
Unlock Better Seeds, Animals, Buildings
   ↓
Expand Farm
   ↓
Repeat
```

---

# 2. Player Progression System

## Player Stats

| Stat             | Description                   |
| ---------------- | ----------------------------- |
| Level            | Represents player progression |
| EXP              | Earned from farming actions   |
| GP (Game Points) | Main currency                 |
| Energy           | Limits actions per session    |
| Reputation       | Unlocks NPCs/events           |
| Farm Rank        | Measures farm prestige        |

---

# 3. EXP & Leveling Formula

## EXP Requirements

Use scalable progression:

EXP_{next}=100\times Level^{1.5}

### Example

| Level   | EXP Needed |
| ------- | ---------- |
| 1 → 2   | 100        |
| 2 → 3   | 282        |
| 3 → 4   | 519        |
| 5 → 6   | 1118       |
| 10 → 11 | 3162       |

---

# 4. Currency System

## Main Currency

### GP (Game Points)

Used for:

* Buying seeds
* Upgrading tools
* Purchasing buildings
* Expanding land
* Hiring workers

---

## Premium Currency (Optional)

### Gems

Used for:

* Instant crop growth
* Exclusive cosmetics
* Special decorations
* Premium seeds
* Event rewards

---

# 5. Crop System

## Crop Properties

Each crop contains:

| Property     | Description               |
| ------------ | ------------------------- |
| Seed Cost    | GP required to plant      |
| Harvest Time | Real-time growth          |
| Yield        | Number of crops produced  |
| GP Reward    | Currency reward           |
| EXP Reward   | Experience reward         |
| Water Need   | Number of watering cycles |
| Season       | Availability              |
| Rarity       | Common → Legendary        |

---

## Starter Crop Table

| Crop       | Growth Time | Seed Cost | Sell Value | GP Profit | EXP     |
| ---------- | ----------- | --------- | ---------- | --------- | ------- |
| Carrot     | 5 min       | 5 GP      | 12 GP      | 7 GP      | 3 EXP   |
| Corn       | 30 min      | 20 GP     | 45 GP      | 25 GP     | 12 EXP  |
| Tomato     | 1 hr        | 50 GP     | 100 GP     | 50 GP     | 25 EXP  |
| Rice       | 2 hrs       | 80 GP     | 170 GP     | 90 GP     | 40 EXP  |
| Strawberry | 4 hrs       | 150 GP    | 320 GP     | 170 GP    | 80 EXP  |
| Pumpkin    | 8 hrs       | 400 GP    | 850 GP     | 450 GP    | 180 EXP |
| Watermelon | 12 hrs      | 700 GP    | 1500 GP    | 800 GP    | 300 EXP |

---

# 6. Crop Growth States

Each crop visually changes over time.

```text
Seeded
 ↓
Sprout
 ↓
Young Plant
 ↓
Mature Plant
 ↓
Harvest Ready
 ↓
Withered (if ignored too long)
```

---

# 7. Farming Actions

| Action           | Energy Cost | Reward        |
| ---------------- | ----------- | ------------- |
| Plant            | 1           | Small EXP     |
| Water            | 1           | Small EXP     |
| Fertilize        | 2           | Faster growth |
| Harvest          | 1           | GP + EXP      |
| Remove Dead Crop | 1           | None          |

---

# 8. Equipment Upgrade System

## Tools

| Tool         | Function           |
| ------------ | ------------------ |
| Watering Can | Water crops        |
| Hoe          | Prepare soil       |
| Harvester    | Faster harvesting  |
| Tractor      | Multi-tile farming |
| Sprinkler    | Auto watering      |

---

## Upgrade Levels

| Upgrade | Effect             |
| ------- | ------------------ |
| Lv 1    | Basic              |
| Lv 2    | +10% speed         |
| Lv 3    | +20% area          |
| Lv 4    | Auto function      |
| Lv 5    | Reduced energy use |

---

# 9. Farm Expansion System

Players unlock additional land.

## Expansion Costs

| Expansion     | Cost       |
| ------------- | ---------- |
| Small Plot    | 1,000 GP   |
| Medium Plot   | 5,000 GP   |
| Large Plot    | 25,000 GP  |
| River Area    | 50,000 GP  |
| Mountain Farm | 100,000 GP |

---

# 10. Time Mechanics

## Real-Time Growth

Crops grow while offline.

### Offline Calculation

* Save server timestamp
* Compare login time
* Calculate completed growth cycles

---

# 11. Weather System

Dynamic weather affects crops.

| Weather | Effect             |
| ------- | ------------------ |
| Sunny   | Faster growth      |
| Rain    | Auto watering      |
| Storm   | Chance of damage   |
| Drought | Higher water usage |
| Snow    | Winter crops only  |

---

# 12. Seasons System

## Four Seasons

| Season | Crop Bonus       |
| ------ | ---------------- |
| Spring | Flower crops     |
| Summer | Fruit crops      |
| Autumn | Pumpkin/rice     |
| Winter | Greenhouse crops |

---

# 13. Soil Quality System

| Soil Type    | Bonus            |
| ------------ | ---------------- |
| Dry Soil     | Cheap            |
| Normal Soil  | Standard         |
| Fertile Soil | +20% yield       |
| Rich Soil    | Rare crop chance |

---

# 14. Crafting System

Players can convert crops into products.

| Input      | Output |
| ---------- | ------ |
| Wheat      | Bread  |
| Milk       | Cheese |
| Tomato     | Sauce  |
| Strawberry | Jam    |

Crafted goods sell for higher GP.

---

# 15. Animal Farming (Mid-Game)

## Animals

| Animal   | Product |
| -------- | ------- |
| Chicken  | Eggs    |
| Cow      | Milk    |
| Sheep    | Wool    |
| Goat     | Cheese  |
| Bee Hive | Honey   |

---

# 16. NPC & Town System

## NPC Functions

| NPC Type  | Role           |
| --------- | -------------- |
| Merchant  | Buys products  |
| Builder   | Farm upgrades  |
| Scientist | Rare seeds     |
| Fisherman | Fishing unlock |
| Mayor     | Quests/events  |

---

# 17. Quest System

## Quest Types

### Daily Quests

* Harvest 20 crops
* Earn 1,000 GP
* Water 50 plants

### Story Quests

* Unlock greenhouse
* Repair town bridge
* Meet all NPCs

### Weekly Challenges

* Grow rare crops
* Top harvest ranking

---

# 18. Achievement System

| Achievement    | Reward       |
| -------------- | ------------ |
| First Harvest  | 100 GP       |
| Farming Expert | Rare Seed    |
| Millionaire    | Decoration   |
| Crop Master    | Tractor Skin |

---

# 19. Random Events

Adds unpredictability.

| Event              | Effect         |
| ------------------ | -------------- |
| Traveling Merchant | Rare seeds     |
| Pest Invasion      | Crop damage    |
| Double Harvest Day | 2x yield       |
| Meteor Shower      | Rare minerals  |
| Golden Crop        | Huge GP reward |

---

# 20. Social Features

## Multiplayer Features

| Feature       | Description    |
| ------------- | -------------- |
| Friend Visits | Visit farms    |
| Trading       | Exchange goods |
| Co-op Farming | Shared tasks   |
| Leaderboards  | Rankings       |
| Guilds        | Team events    |

---

# 21. Monetization (Optional)

## Ethical Monetization

### Cosmetic Only Preferred

* Farm skins
* Character outfits
* Decorative items
* Seasonal themes

### Optional Convenience

* Extra storage
* Faster timers
* Auto harvest tickets

Avoid pay-to-win mechanics.

---

# 22. Energy/Stamina System

Prevents excessive grinding.

## Formula

Energy_{max}=50+(Level\times5)

Energy regenerates:

* 1 point every 5 minutes
* Food restores energy instantly

---

# 23. Economy Balance

## GP Flow Targets

| Stage      | GP/hr        |
| ---------- | ------------ |
| Early Game | 500–2,000    |
| Mid Game   | 5,000–20,000 |
| Late Game  | 50,000+      |

---

# 24. Anti-Abuse Systems

| Problem       | Solution               |
| ------------- | ---------------------- |
| Time Cheating | Server-side time       |
| Botting       | Action patterns        |
| Exploits      | Transaction validation |
| Duplication   | Unique item IDs        |

---

# 25. Save System

## Cloud Save Recommended

Store:

* Inventory
* Crop timers
* Equipment
* Currency
* Quest progress

---

# 26. UI/UX Design

## Main HUD

### Top Bar

* GP
* Gems
* Energy
* EXP Bar
* Notifications

### Bottom Menu

* Shop
* Inventory
* Build
* Social
* Quests

---

# 27. Sound Design

| Audio    | Example       |
| -------- | ------------- |
| Harvest  | Soft pop      |
| Watering | Splash        |
| Level Up | Celebration   |
| Rain     | Ambient       |
| UI Click | Soft wood tap |

---

# 28. Art Direction

## Visual Style

* Bright colors
* Rounded shapes
* Relaxing atmosphere
* Seasonal visual changes
* Animated crops

---

# 29. Technical Architecture

## Recommended Stack

### Frontend

* Unity 2D
* Godot
* PhaserJS (web)

### Backend

* Node.js
* Firebase
* PlayFab

### Database

* MongoDB
* Firestore

---

# 30. Recommended MVP (Minimum Viable Product)

Start with:

## MVP Features

* Tile farming
* 5 crops
* GP + EXP
* Tool upgrades
* Harvest timers
* Save system
* Simple shop
* Basic quests

---

# 31. Future Expansion Ideas

## Late-Game Content

* Fishing
* Mining
* Cooking
* Greenhouse
* Factory automation
* Farm competitions
* Seasonal festivals
* Pets
* Drone farming

---

# 32. Suggested Balancing Philosophy

## Early Game

Fast rewards and frequent leveling.

## Mid Game

Introduce strategy and optimization.

## Late Game

Automation and prestige systems.

---

# 33. Recommended Game Loop Timing

| Session Type | Activity            |
| ------------ | ------------------- |
| 5 Minutes    | Harvest quick crops |
| 15 Minutes   | Manage farm         |
| 30 Minutes   | Complete quests     |
| Daily        | Long crops/events   |

---

# 34. Retention Systems

## Daily Login Rewards

| Day | Reward     |
| --- | ---------- |
| 1   | 100 GP     |
| 2   | Seeds      |
| 3   | Fertilizer |
| 7   | Rare Seed  |

---

# 35. Prestige / Rebirth System (Late Game)

After high-level progression:

* Reset farm progression
* Gain permanent bonuses
* Unlock exclusive crops
* Increase GP multiplier

---

# 36. Suggested Folder Structure (Game Dev)

```text
Game/
├── Art/
├── Audio/
├── Prefabs/
├── Scripts/
│   ├── Crop/
│   ├── Inventory/
│   ├── SaveSystem/
│   ├── Economy/
│   ├── Player/
│   └── UI/
├── Scenes/
├── Animations/
└── Data/
```

---

# 37. Example Crop Data JSON

```json
{
  "cropName": "Tomato",
  "seedCost": 50,
  "growTimeHours": 1,
  "sellPrice": 100,
  "expReward": 25,
  "waterNeeded": 2
}
```

---

# 38. Core Balancing Recommendations

## Ideal Reward Formula

Reward=(BaseValue\timesGrowthTimeMultiplier\timesRarityMultiplier)

This keeps longer crops more profitable without breaking economy balance.

---

# 39. Endgame Vision

The farm evolves from:

* Small manual farm
  → automated smart farming empire
  → multiplayer trading hub
  → seasonal competitive economy

---

# 40. Recommended Next Step

Before development:

1. Finalize economy balance
2. Decide online vs offline
3. Choose engine
4. Create UI wireframes
5. Prototype crop system
6. Build save/load system first

---

# Suggested Development Order

## Phase 1

* Grid farming
* Crop growth
* Save system

## Phase 2

* Economy
* Upgrades
* Quests

## Phase 3

* Multiplayer
* Events
* LiveOps

## Phase 4

* Endgame systems
* Automation
* Seasonal content

---
