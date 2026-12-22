/*
    cor-RU - a russian localization mod for corru.observer;
    see https://github.com/cor-RU/cor-RU for more info

    > load.js
    just a thingy to patch up stuff after the rest of da mod is loaded!
    also a small quality of life addition: you can now walk with ya keyboard even if its toggled to a language with cyrillic alphabet
*/



cor_ru.observer.page.func()
cor_ru.processReadout()
/* ----------------------------------------------------------------------------------------------
   MOTH CHAT: "about the embassy" (mth++<page.dialoguePrefix>)

   the embassy page declares its own page.mothChat ({startName: "about the embassy",
   getDest: () => `mth++${page.dialoguePrefix}`}) and registers its own english
   env.dialogues.mthembresp / env.dialogues["mth++embassy"] - and it does all of that *after*
   this file has run, so a one-time Object.assign() of our translations just gets stomped right
   back into english. so instead we re-claim our translated entries whenever the page swaps them
   out (identity check, so a dialogue that is already ours is never needlessly replaced), and we
   keep the button itself - both its label and its destination - pointed at the translation.
---------------------------------------------------------------------------------------------- */

function cor_ruEmbassyLocalization() {
    return window.env?.localization?.page?.embassy
}

// takes our translated embassy dialogues back from the page (only where the live entry isn't ours)
function cor_ruClaimEmbassyDialogues() {
    const localized = cor_ruEmbassyLocalization()
    if (!localized?.dialogues || !window.env?.dialogues) return

    for (const key of Object.keys(localized.dialogues)) {
        if (env.dialogues[key] !== localized.dialogues[key]) env.dialogues[key] = localized.dialogues[key]
    }
}

var cor_ruMothChatPatched = null // page.mothChat is rebuilt on every page load, so we patch each new object once

function cor_ruPageObject() {
    return (typeof page !== 'undefined' ? page : window.page)
}

function cor_ruPatchMothChat() {
    const localized = cor_ruEmbassyLocalization()
    const mothChat = cor_ruPageObject()?.mothChat
    if (!localized?.dialogues || !mothChat || cor_ruMothChatPatched === mothChat) return

    cor_ruMothChatPatched = mothChat
    mothChat.startName = localized.strings?.['about the embassy'] ?? 'о посольстве' // the button label

    // the page's own getDest can point at a prefix we have no translation for, so keep it sane
    mothChat.getDest = () => {
        cor_ruClaimEmbassyDialogues() // in case the page re-registered the english one a moment ago
        const dest = `mth++${cor_ruPageObject()?.dialoguePrefix}`
        if (env.dialogues?.[dest] === localized.dialogues[dest]) return dest
        if (localized.dialogues['mth++embassy']) return 'mth++embassy'
        return dest
    }
}

/* ----------------------------------------------------------------------------------------------
   MOTH COMMENT: the embassy's random greeting lines (page.mothComment)

   page.mothComment is a *function*, and the embassy hands back one of a few generic "welcome"
   comments depending on PAGE!!embassy_day (case 2 / case 1 / the default branch). the page
   rebuilds the whole page object - mothComment included - on every load, so (same trick as with
   mothChat above) we wrap each new function once and swap in the russian line whenever moth says
   one of the greetings below. everything else (stage-specific comments, "anything else on your
   mind?", the weirdload note) is left exactly as the page wrote it.
---------------------------------------------------------------------------------------------- */

var cor_ruMothCommentGreetings = {
    'did she really label this memory as "suspicion"? or was that funfriend? that\'s kinda ominous':
        'она правда назвала это воспоминание "подозрением"? или это фанфренд постарался? как-то жутковато',
    'there are so few distinct thoughtforms here... then again it could just be one part of the embassy':
        'тут так мало отдельных мыслеформ... хотя, может, это просто одна часть посольства',
    'this is the most dense thoughtform i think i\'ve ever seen... they have such a strange way of storing data':
        'это самая плотная мыслеформа, которую я, кажется, вообще видел... у них такой странный способ хранить данные'
}

var cor_ruMothCommentPatched = null // page.mothComment is rebuilt on every page load, so we wrap each new function once

function cor_ruPatchMothComment() {
    const pageObj = cor_ruPageObject()
    const mothComment = pageObj?.mothComment
    if (typeof mothComment !== 'function' || cor_ruMothCommentPatched === mothComment) return

    const originalMothComment = mothComment
    const patchedMothComment = function (...args) {
        const line = originalMothComment.apply(this, args)
        return cor_ruMothCommentGreetings[line] ?? line // anything we don't know stays english
    }

    cor_ruMothCommentPatched = patchedMothComment
    pageObj.mothComment = patchedMothComment
}

function cor_ruApplyEmbassyLocalization() {
    cor_ruClaimEmbassyDialogues()
    cor_ruPatchMothChat()
    cor_ruPatchMothComment()
}

cor_ruApplyEmbassyLocalization()
setInterval(cor_ruApplyEmbassyLocalization, 500)
cor_ru.observer.page.observe()

document.addEventListener('corru_resources_added', ()=>{cor_ru.updateResources()})


function stepKey(key) {
    //we don't let any steps happen under certain circumstances
    if(
        env.stage.freemove ||
        env.stage.justStepped || 
        body.classList.contains('stage-transition') || 
        body.classList.contains('cull-stage') || 
        body.classList.contains('in-dialogue') || 
        body.classList.contains('in-combat') ||
        body.classList.contains('in-melee') ||
        document.documentElement.classList.contains('cutscene') || 
        document.activeElement.tagName == 'INPUT' ||
        document.activeElement.tagName == 'TEXTAREA'
    ) {
        return
    } else {
        env.stage.justStepped = true
        setTimeout(() => {env.stage.justStepped = false}, 100)
    }

    let homeBox = stageCoordinatesFromId('creature')
    let homePlate = elementAtStageCoordinates(homeBox.x, homeBox.y)
    var targetSquare
    var moving = false
    let closeMenu = true // suggestion per @ripplesplash from corrucord - previously closed menu immediately unless it was Z

    // --- walk cyrillic style!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
    if (key.toLowerCase() == 'ц') key = 'w'
    else if (key.toLowerCase() == 'ф') key = 'a'
    else if (key.toLowerCase() == 'ы') key = 's'
    else if (key.toLowerCase() == 'в') key = 'd'
    else if (key.toLowerCase() == 'й') key = 'q'
    else if (key.toLowerCase() == 'у') key = 'e'
    else if (key.toLowerCase() == 'я') key = 'z'

    switch(key.toLowerCase()) {
        //movement
        case "arrowup":
        case "w": //move in direction you're looking
            moving = "forward"
        break;

        case "arrowleft":
        case "a": // turn left
            if(env.pressedKeys.shift) moving = "strafeleft"
            else playerTurn({clockwise: false})
        break;

        case "arrowdown":
        case "s": //away from where you're looking
            moving = "back"
        break;

        case "arrowright":
        case "d": //turn right
            if(env.pressedKeys.shift) moving = "straferight"
            else playerTurn()
        break;	

        case "e":
            //we only want this happening on stages where it's expected
            if(document.querySelector('#stage-navigator .swap') || check("TEMP!!allowswap")) toggleSwapCam()
        break

        case "q":
            switch(body.getAttribute('quality')) {
                case "regular":
                    setQualityPreference('low')
                break

                case "low":
                    setQualityPreference('regular')
                break
            }
        break;

        case "z":
            if(page.partyMenuEnabled) togglePartyMenu()
            closeMenu = false;
        break;

        default:
            closeMenu = false;
        break;
    }

    //close any open menus
    if(body.classList.contains('in-menu') && closeMenu) exitMenu(false)

    if(moving) {
        var modifier = 1;
        if(moving == "back") modifier = -1;

        switch(env.stage.lastMoved) {
            case "up":
                if (moving === "strafeleft") targetSquare = elementAtStageCoordinates(homeBox.x + 1, homeBox.y)
                else if (moving === "straferight") targetSquare = elementAtStageCoordinates(homeBox.x - 1, homeBox.y)
                else targetSquare = elementAtStageCoordinates(homeBox.x, homeBox.y + modifier);
            break

            case "right":
                if (moving === "strafeleft") targetSquare = elementAtStageCoordinates(homeBox.x, homeBox.y - 1);
                else if (moving === "straferight") targetSquare = elementAtStageCoordinates(homeBox.x, homeBox.y + 1);
                else targetSquare = elementAtStageCoordinates(homeBox.x + modifier, homeBox.y);
            break

            case "down":
                if (moving === "strafeleft") targetSquare = elementAtStageCoordinates(homeBox.x - 1, homeBox.y);
                else if (moving === "straferight") targetSquare = elementAtStageCoordinates(homeBox.x + 1, homeBox.y);
                else targetSquare = elementAtStageCoordinates(homeBox.x, homeBox.y - modifier);
            break

            case "left":
                if (moving === "strafeleft") targetSquare = elementAtStageCoordinates(homeBox.x, homeBox.y + 1);
                else if (moving === "straferight") targetSquare = elementAtStageCoordinates(homeBox.x, homeBox.y - 1);
                else targetSquare = elementAtStageCoordinates(homeBox.x - modifier, homeBox.y);
            break
        }
    }
    
    if(targetSquare != undefined) {
        gridMoveTo(homePlate, targetSquare);
        step()
        if(!env.stage.enemyPause) enemyStep()
    }
}

page.formedDefinitionStrings = undefined // evil!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!