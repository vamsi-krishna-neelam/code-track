package tracker;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.dao.DuplicateKeyException;
import com.fasterxml.jackson.databind.*;
import java.util.*;
import java.time.*;
import java.security.*;
import static org.springframework.http.HttpStatus.*;

@SpringBootApplication
public class App {
    public static void main(String[] args) { Local.start(); }
}

record Member(long id,String name,String email,boolean admin) {}
abstract class Access {
    final JdbcTemplate db;
    Access(JdbcTemplate db){this.db=db;}
    String digest(String token) {
        try {return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(java.nio.charset.StandardCharsets.UTF_8)));}
        catch(NoSuchAlgorithmException e){throw new IllegalStateException(e);}
    }
    Member member(String token){
        return db.query("select id,display_name,email,is_admin from accounts join sessions on owner_id=id where token_hash=? and expires>now()",
            (r,i)->new Member(r.getLong(1),r.getString(2),r.getString(3),r.getBoolean(4)),digest(token))
            .stream().findFirst().orElseThrow(()->new ResponseStatusException(UNAUTHORIZED));
    }
}

@RestController
@Profile("auth")
@RequestMapping("/api/auth")
class Identity extends Access {
    Identity(JdbcTemplate db){super(db);}
    final BCryptPasswordEncoder encoder=new BCryptPasswordEncoder(12);
    record Credentials(String name,String email,String password){}
    @GetMapping Member me(@CookieValue(defaultValue="") String sid){return member(sid);}
    @PostMapping(value={"/login","/register"},consumes="application/json")
    ResponseEntity<Member> enter(@RequestBody Credentials c,jakarta.servlet.http.HttpServletRequest request){
        String email=Objects.toString(c.email(),"").strip().toLowerCase(Locale.ROOT);
        String name=Objects.toString(c.name(),"").strip();
        if(email.length()>254 || !email.matches("[^@\\s]+@[^@\\s]+") || c.password()==null ||
           c.password().length()<8 || c.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72)
            throw new ResponseStatusException(BAD_REQUEST);
        if(request.getRequestURI().endsWith("/register")){
            if(name.isEmpty()||name.length()>80)throw new ResponseStatusException(BAD_REQUEST);
            try{db.update("insert into accounts(display_name,email,password_hash) values(?,?,?)",name,email,encoder.encode(c.password()));}
            catch(DuplicateKeyException e){throw new ResponseStatusException(CONFLICT);}
        }
        var row=db.queryForList("select id,password_hash from accounts where email=?",email);
        if(row.isEmpty()||!encoder.matches(c.password(),(String)row.getFirst().get("password_hash")))
            throw new ResponseStatusException(UNAUTHORIZED);
        byte[] bytes=new byte[32];
        new SecureRandom().nextBytes(bytes);
        String sid=HexFormat.of().formatHex(bytes);
        db.update("delete from sessions where expires<=now()");
        db.update("insert into sessions values(?,?,now()+interval '7 days')",digest(sid),row.getFirst().get("id"));
        return ResponseEntity.ok().header("Set-Cookie",cookie(sid,604800)).body(member(sid));
    }
    String cookie(String value,int age){
        return ResponseCookie.from("sid",value).httpOnly(true).sameSite("Strict").path("/api")
            .secure(Boolean.parseBoolean(System.getenv("COOKIE_SECURE"))).maxAge(age).build().toString();
    }
    @PostMapping(value="/logout",consumes="application/json")
    ResponseEntity<Void> logout(@CookieValue(defaultValue="") String sid){
        db.update("delete from sessions where token_hash=?",digest(sid));
        return ResponseEntity.noContent().header("Set-Cookie",cookie("",0)).build();
    }
    @GetMapping("/members")
    List<Member> members(@CookieValue(defaultValue="") String sid){
        if(!member(sid).admin())throw new ResponseStatusException(FORBIDDEN);
        return db.query("select id,display_name,email,is_admin from accounts order by id",
            (r,i)->new Member(r.getLong(1),r.getString(2),r.getString(3),r.getBoolean(4)));
    }
}

@RestController
@Profile("tracker")
@RequestMapping("/api/book")
class Journal extends Access {
    Journal(JdbcTemplate db){super(db);}
    record Book(long owner,long revision,JsonNode problems){}
    @GetMapping
    ResponseEntity<String> read(@CookieValue(defaultValue="") String sid,@RequestParam(defaultValue="-1") long since){
        long id=member(sid).id();
        db.update("insert into notebooks(owner_id) values(?) on conflict do nothing",id);
        String json=db.queryForObject("select case when revision<>? then json_build_object('owner',owner_id,'revision',revision,'problems',problems)::text end from notebooks where owner_id=?",String.class,since,id);
        return json==null?ResponseEntity.noContent().build():ResponseEntity.ok().contentType(MediaType.APPLICATION_JSON).body(json);
    }
    @PutMapping(consumes="application/json")
    long save(@CookieValue(defaultValue="") String sid,@RequestBody Book b){
        long id=member(sid).id();
        if(id!=b.owner())throw new ResponseStatusException(FORBIDDEN);
        if(b.problems()==null||!b.problems().isArray()||b.problems().toString().length()>8000000)throw new ResponseStatusException(BAD_REQUEST);
        for(var p:b.problems())if(!p.path("title").isTextual()||!p.path("attempts").isArray()||!p.path("reviews").isArray())throw new ResponseStatusException(BAD_REQUEST);
        if(db.update("update notebooks set revision=revision+1,problems=?::jsonb where owner_id=? and revision=?",b.problems().toString(),id,b.revision())!=1)
            throw new ResponseStatusException(CONFLICT);
        return b.revision()+1;
    }
}
